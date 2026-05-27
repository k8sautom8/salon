package v1

import (
	"context"
	"strings"

	"github.com/lithammer/shortuuid/v4"
	"github.com/pkg/errors"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"google.golang.org/protobuf/types/known/emptypb"

	v1pb "github.com/usememos/memos/proto/gen/api/v1"
	"github.com/usememos/memos/store"
)

func constructSalonHolidayName(uid string) string {
	return "salon/holidays/" + uid
}

func extractSalonHolidayUIDFromName(name string) (string, error) {
	parts := strings.Split(name, "/")
	if len(parts) != 3 || parts[0] != "salon" || parts[1] != "holidays" || parts[2] == "" {
		return "", errors.Errorf("invalid holiday name: %s", name)
	}
	return parts[2], nil
}

func convertSalonHolidayFromStore(item *store.SalonHoliday) *v1pb.SalonHoliday {
	return &v1pb.SalonHoliday{
		Name:  constructSalonHolidayName(item.UID),
		Date:  item.HolidayDate,
		Label: item.Label,
	}
}

// ListSalonHolidays lists bank holidays and other salon-wide closed dates.
func (s *APIV1Service) ListSalonHolidays(ctx context.Context, _ *v1pb.ListSalonHolidaysRequest) (*v1pb.ListSalonHolidaysResponse, error) {
	holidays, err := s.Store.ListSalonHolidays(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to list holidays: %v", err)
	}
	result := make([]*v1pb.SalonHoliday, 0, len(holidays))
	for _, item := range holidays {
		result = append(result, convertSalonHolidayFromStore(item))
	}
	return &v1pb.ListSalonHolidaysResponse{Holidays: result}, nil
}

// CreateSalonHoliday adds a bank holiday for administrators.
func (s *APIV1Service) CreateSalonHoliday(ctx context.Context, request *v1pb.CreateSalonHolidayRequest) (*v1pb.SalonHoliday, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}
	if request.Holiday == nil || strings.TrimSpace(request.Holiday.Date) == "" {
		return nil, status.Errorf(codes.InvalidArgument, "holiday date is required")
	}
	date := strings.TrimSpace(request.Holiday.Date)
	existing, err := s.Store.GetSalonHoliday(ctx, &store.FindSalonHoliday{HolidayDate: &date})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to check holiday: %v", err)
	}
	if existing != nil {
		return nil, status.Errorf(codes.AlreadyExists, "a holiday already exists on this date")
	}

	created, err := s.Store.CreateSalonHoliday(ctx, &store.SalonHoliday{
		UID:         shortuuid.New(),
		HolidayDate: date,
		Label:       strings.TrimSpace(request.Holiday.Label),
	})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to create holiday: %v", err)
	}
	return convertSalonHolidayFromStore(created), nil
}

// DeleteSalonHoliday archives a bank holiday for administrators.
func (s *APIV1Service) DeleteSalonHoliday(ctx context.Context, request *v1pb.DeleteSalonHolidayRequest) (*emptypb.Empty, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}
	uid, err := extractSalonHolidayUIDFromName(request.Name)
	if err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "%v", err)
	}
	if err := s.Store.DeleteSalonHoliday(ctx, uid); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to delete holiday: %v", err)
	}
	return &emptypb.Empty{}, nil
}
