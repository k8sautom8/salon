package v1

import (
	"context"
	"strings"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	v1pb "github.com/usememos/memos/proto/gen/api/v1"
	"github.com/usememos/memos/store"
)

func (s *APIV1Service) salonWorkerByDisplayName(ctx context.Context, displayName string) (*store.SalonCatalogWorker, error) {
	displayName = strings.TrimSpace(displayName)
	if displayName == "" {
		return nil, status.Errorf(codes.InvalidArgument, "specialist name is required")
	}
	workers, err := s.Store.ListSalonCatalogWorkers(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to list specialists: %v", err)
	}
	for _, worker := range workers {
		if worker.Name == displayName {
			return worker, nil
		}
	}
	return nil, status.Errorf(codes.NotFound, "specialist not found: %s", displayName)
}

func parseSalonServiceUIDsFromNames(names []string) ([]string, error) {
	uids := make([]string, 0, len(names))
	for _, name := range names {
		uid, err := extractSalonServiceUIDFromName(name)
		if err != nil {
			return nil, status.Errorf(codes.InvalidArgument, "%v", err)
		}
		uids = append(uids, uid)
	}
	return uids, nil
}

func (s *APIV1Service) saveSalonWorkerOfferedServices(ctx context.Context, workerUID string, serviceNames []string) error {
	serviceUIDs, err := parseSalonServiceUIDsFromNames(serviceNames)
	if err != nil {
		return err
	}
	for _, uid := range serviceUIDs {
		existing, err := s.Store.GetSalonCatalogService(ctx, &store.FindSalonCatalogService{UID: &uid})
		if err != nil {
			return status.Errorf(codes.Internal, "failed to get service: %v", err)
		}
		if existing == nil {
			return status.Errorf(codes.InvalidArgument, "unknown service: %s", constructSalonServiceName(uid))
		}
	}
	if err := s.Store.SetSalonWorkerServices(ctx, workerUID, serviceUIDs); err != nil {
		return status.Errorf(codes.Internal, "failed to save specialist services: %v", err)
	}
	return nil
}

func (s *APIV1Service) convertSalonWorkerFromStoreWithServices(ctx context.Context, item *store.SalonCatalogWorker, bookable bool) (*v1pb.SalonWorker, error) {
	serviceUIDs, err := s.Store.ListSalonWorkerServiceUIDs(ctx, item.UID)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to list specialist services: %v", err)
	}
	offered := make([]string, 0, len(serviceUIDs))
	for _, uid := range serviceUIDs {
		offered = append(offered, constructSalonServiceName(uid))
	}
	return &v1pb.SalonWorker{
		Name:                 constructSalonWorkerName(item.UID),
		DisplayName:          item.Name,
		ImageUrl:             item.ImageURL,
		Bookable:             bookable,
		OfferedServiceNames:  offered,
	}, nil
}

func (s *APIV1Service) salonWorkerOffersService(ctx context.Context, workerDisplayName, serviceDisplayName string) (bool, error) {
	worker, err := s.salonWorkerByDisplayName(ctx, workerDisplayName)
	if err != nil {
		return false, err
	}
	services, err := s.Store.ListSalonCatalogServicesForWorker(ctx, worker.UID)
	if err != nil {
		return false, status.Errorf(codes.Internal, "failed to list specialist services: %v", err)
	}
	for _, service := range services {
		if service.Name == serviceDisplayName {
			return true, nil
		}
	}
	return false, nil
}
