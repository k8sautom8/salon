package v1

import (
	"context"
	"strings"
	"unicode"

	"github.com/lithammer/shortuuid/v4"
	"github.com/pkg/errors"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"google.golang.org/protobuf/types/known/emptypb"

	v1pb "github.com/usememos/memos/proto/gen/api/v1"
	"github.com/usememos/memos/store"
)

func extractSalonServiceUIDFromName(name string) (string, error) {
	parts := strings.Split(name, "/")
	if len(parts) != 3 || parts[0] != "salon" || parts[1] != "services" || parts[2] == "" {
		return "", errors.Errorf("invalid service name: %s", name)
	}
	return parts[2], nil
}

func extractSalonWorkerUIDFromName(name string) (string, error) {
	parts := strings.Split(name, "/")
	if len(parts) != 3 || parts[0] != "salon" || parts[1] != "workers" || parts[2] == "" {
		return "", errors.Errorf("invalid worker name: %s", name)
	}
	return parts[2], nil
}

func (s *APIV1Service) requireSalonAdmin(ctx context.Context) (*store.User, error) {
	user, err := s.fetchCurrentUser(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get user")
	}
	if user == nil {
		return nil, status.Errorf(codes.Unauthenticated, "user not authenticated")
	}
	if user.Role != store.RoleAdmin {
		return nil, status.Errorf(codes.PermissionDenied, "permission denied")
	}
	return user, nil
}

func generateSalonItemUID(displayName string) string {
	var builder strings.Builder
	lastDash := false
	for _, r := range strings.ToLower(strings.TrimSpace(displayName)) {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			builder.WriteRune(r)
			lastDash = false
			continue
		}
		if (r == ' ' || r == '-' || r == '_') && builder.Len() > 0 && !lastDash {
			builder.WriteByte('-')
			lastDash = true
		}
	}
	uid := strings.Trim(builder.String(), "-")
	if uid == "" {
		return shortuuid.New()
	}
	return uid
}

func (s *APIV1Service) uniqueSalonServiceUID(ctx context.Context, baseUID string) (string, error) {
	uid := baseUID
	for suffix := 0; suffix < 100; suffix++ {
		if suffix > 0 {
			uid = baseUID + "-" + shortuuid.New()[:6]
		}
		existing, err := s.Store.GetSalonCatalogService(ctx, &store.FindSalonCatalogService{UID: &uid})
		if err != nil {
			return "", err
		}
		if existing == nil {
			return uid, nil
		}
	}
	return "", errors.New("failed to generate unique service id")
}

func (s *APIV1Service) uniqueSalonWorkerUID(ctx context.Context, baseUID string) (string, error) {
	uid := baseUID
	for suffix := 0; suffix < 100; suffix++ {
		if suffix > 0 {
			uid = baseUID + "-" + shortuuid.New()[:6]
		}
		existing, err := s.Store.GetSalonCatalogWorker(ctx, &store.FindSalonCatalogWorker{UID: &uid})
		if err != nil {
			return "", err
		}
		if existing == nil {
			return uid, nil
		}
	}
	return "", errors.New("failed to generate unique worker id")
}

func convertSalonServiceFromStore(item *store.SalonCatalogService) *v1pb.SalonServiceItem {
	return &v1pb.SalonServiceItem{
		Name:            constructSalonServiceName(item.UID),
		DisplayName:     item.Name,
		Price:           item.Price,
		ImageUrl:        item.ImageURL,
		DurationMinutes: salonAppointmentDurationMinutes(item.DurationMinutes),
	}
}

func convertSalonWorkerFromStore(item *store.SalonCatalogWorker) *v1pb.SalonWorker {
	return &v1pb.SalonWorker{
		Name:        constructSalonWorkerName(item.UID),
		DisplayName: item.Name,
		ImageUrl:    item.ImageURL,
	}
}

// CreateSalonService adds a bookable service for administrators.
func (s *APIV1Service) CreateSalonService(ctx context.Context, request *v1pb.CreateSalonServiceRequest) (*v1pb.SalonServiceItem, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}
	if request.Service == nil || strings.TrimSpace(request.Service.DisplayName) == "" {
		return nil, status.Errorf(codes.InvalidArgument, "display name is required")
	}

	baseUID := generateSalonItemUID(request.Service.DisplayName)
	uid, err := s.uniqueSalonServiceUID(ctx, baseUID)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to generate service id: %v", err)
	}
	sortOrder, err := s.Store.NextSalonCatalogServiceSortOrder(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get sort order: %v", err)
	}

	durationMinutes := normalizeSalonServiceDuration(request.Service.DurationMinutes)
	created, err := s.Store.CreateSalonCatalogService(ctx, &store.SalonCatalogService{
		UID:             uid,
		Name:            strings.TrimSpace(request.Service.DisplayName),
		Price:           strings.TrimSpace(request.Service.Price),
		ImageURL:        strings.TrimSpace(request.Service.ImageUrl),
		DurationMinutes: durationMinutes,
		SortOrder:       sortOrder,
	})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to create service: %v", err)
	}
	return convertSalonServiceFromStore(created), nil
}

// UpdateSalonService updates a bookable service for administrators.
func (s *APIV1Service) UpdateSalonService(ctx context.Context, request *v1pb.UpdateSalonServiceRequest) (*v1pb.SalonServiceItem, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}
	if request.Service == nil {
		return nil, status.Errorf(codes.InvalidArgument, "service is required")
	}

	uid, err := extractSalonServiceUIDFromName(request.Service.Name)
	if err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "%v", err)
	}
	existing, err := s.Store.GetSalonCatalogService(ctx, &store.FindSalonCatalogService{UID: &uid})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get service: %v", err)
	}
	if existing == nil {
		return nil, status.Errorf(codes.NotFound, "service not found")
	}

	name := strings.TrimSpace(request.Service.DisplayName)
	if name == "" {
		name = existing.Name
	}
	price := strings.TrimSpace(request.Service.Price)
	imageURL := strings.TrimSpace(request.Service.ImageUrl)

	durationMinutes := normalizeSalonServiceDuration(request.Service.DurationMinutes)
	if request.Service.DurationMinutes == 0 {
		durationMinutes = existing.DurationMinutes
	}
	if err := s.Store.UpdateSalonCatalogService(ctx, &store.UpdateSalonCatalogService{
		UID:             uid,
		Name:            &name,
		Price:           &price,
		ImageURL:        &imageURL,
		DurationMinutes: &durationMinutes,
	}); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to update service: %v", err)
	}

	updated, err := s.Store.GetSalonCatalogService(ctx, &store.FindSalonCatalogService{UID: &uid})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get service: %v", err)
	}
	return convertSalonServiceFromStore(updated), nil
}

// DeleteSalonService archives a bookable service for administrators.
func (s *APIV1Service) DeleteSalonService(ctx context.Context, request *v1pb.DeleteSalonServiceRequest) (*emptypb.Empty, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}

	uid, err := extractSalonServiceUIDFromName(request.Name)
	if err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "%v", err)
	}
	existing, err := s.Store.GetSalonCatalogService(ctx, &store.FindSalonCatalogService{UID: &uid})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get service: %v", err)
	}
	if existing == nil {
		return nil, status.Errorf(codes.NotFound, "service not found")
	}
	if err := s.Store.DeleteSalonWorkerServicesByService(ctx, uid); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to delete service links: %v", err)
	}
	if err := s.Store.DeleteSalonCatalogService(ctx, uid); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to delete service: %v", err)
	}
	return &emptypb.Empty{}, nil
}

// CreateSalonWorker adds a salon specialist for administrators.
func (s *APIV1Service) CreateSalonWorker(ctx context.Context, request *v1pb.CreateSalonWorkerRequest) (*v1pb.SalonWorker, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}
	if request.Worker == nil || strings.TrimSpace(request.Worker.DisplayName) == "" {
		return nil, status.Errorf(codes.InvalidArgument, "display name is required")
	}

	baseUID := generateSalonItemUID(request.Worker.DisplayName)
	uid, err := s.uniqueSalonWorkerUID(ctx, baseUID)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to generate worker id: %v", err)
	}
	sortOrder, err := s.Store.NextSalonCatalogWorkerSortOrder(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get sort order: %v", err)
	}

	created, err := s.Store.CreateSalonCatalogWorker(ctx, &store.SalonCatalogWorker{
		UID:       uid,
		Name:      strings.TrimSpace(request.Worker.DisplayName),
		ImageURL:  strings.TrimSpace(request.Worker.ImageUrl),
		SortOrder: sortOrder,
	})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to create worker: %v", err)
	}
	if err := s.saveSalonWorkerOfferedServices(ctx, created.UID, request.Worker.OfferedServiceNames); err != nil {
		return nil, err
	}
	return s.convertSalonWorkerFromStoreWithServices(ctx, created, true)
}

// UpdateSalonWorker updates a salon specialist for administrators.
func (s *APIV1Service) UpdateSalonWorker(ctx context.Context, request *v1pb.UpdateSalonWorkerRequest) (*v1pb.SalonWorker, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}
	if request.Worker == nil {
		return nil, status.Errorf(codes.InvalidArgument, "worker is required")
	}

	uid, err := extractSalonWorkerUIDFromName(request.Worker.Name)
	if err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "%v", err)
	}
	existing, err := s.Store.GetSalonCatalogWorker(ctx, &store.FindSalonCatalogWorker{UID: &uid})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get worker: %v", err)
	}
	if existing == nil {
		return nil, status.Errorf(codes.NotFound, "worker not found")
	}

	name := strings.TrimSpace(request.Worker.DisplayName)
	if name == "" {
		name = existing.Name
	}
	imageURL := strings.TrimSpace(request.Worker.ImageUrl)

	if err := s.Store.UpdateSalonCatalogWorker(ctx, &store.UpdateSalonCatalogWorker{
		UID:      uid,
		Name:     &name,
		ImageURL: &imageURL,
	}); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to update worker: %v", err)
	}
	if err := s.saveSalonWorkerOfferedServices(ctx, uid, request.Worker.OfferedServiceNames); err != nil {
		return nil, err
	}

	updated, err := s.Store.GetSalonCatalogWorker(ctx, &store.FindSalonCatalogWorker{UID: &uid})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get worker: %v", err)
	}
	return s.convertSalonWorkerFromStoreWithServices(ctx, updated, true)
}

// DeleteSalonWorker archives a salon specialist for administrators.
func (s *APIV1Service) DeleteSalonWorker(ctx context.Context, request *v1pb.DeleteSalonWorkerRequest) (*emptypb.Empty, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}

	uid, err := extractSalonWorkerUIDFromName(request.Name)
	if err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "%v", err)
	}
	existing, err := s.Store.GetSalonCatalogWorker(ctx, &store.FindSalonCatalogWorker{UID: &uid})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get worker: %v", err)
	}
	if existing == nil {
		return nil, status.Errorf(codes.NotFound, "worker not found")
	}
	if err := s.Store.DeleteSalonWorkerServicesByWorker(ctx, uid); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to delete specialist services: %v", err)
	}
	if err := s.Store.DeleteSalonCatalogWorker(ctx, uid); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to delete worker: %v", err)
	}
	return &emptypb.Empty{}, nil
}
