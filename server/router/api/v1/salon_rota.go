package v1

import (
	"context"
	"fmt"
	"strings"

	"github.com/lithammer/shortuuid/v4"
	"github.com/pkg/errors"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"google.golang.org/protobuf/types/known/emptypb"

	v1pb "github.com/usememos/memos/proto/gen/api/v1"
	"github.com/usememos/memos/store"
)

func constructSalonRotaName(uid string) string {
	return fmt.Sprintf("salon/rota/%s", uid)
}

func extractSalonRotaUIDFromName(name string) (string, error) {
	parts := strings.Split(name, "/")
	if len(parts) != 3 || parts[0] != "salon" || parts[1] != "rota" || parts[2] == "" {
		return "", errors.Errorf("invalid rota name: %s", name)
	}
	return parts[2], nil
}

func convertSalonRotaFromStore(entry *store.SalonRotaEntry) *v1pb.SalonRotaEntry {
	return &v1pb.SalonRotaEntry{
		Name:              constructSalonRotaName(entry.UID),
		WorkerName:        entry.WorkerName,
		LastBookableDate:  entry.LastBookableDate,
		AbsentStartDate:   entry.AbsentStartDate,
		AbsentEndDate:     entry.AbsentEndDate,
		CoverWorkerName:   entry.CoverWorkerName,
		CoverStartDate:    entry.CoverStartDate,
		CoverEndDate:      entry.CoverEndDate,
		Note:              entry.Note,
	}
}

func normalizeSalonRotaEntry(entry *v1pb.SalonRotaEntry) {
	entry.WorkerName = strings.TrimSpace(entry.WorkerName)
	entry.LastBookableDate = strings.TrimSpace(entry.LastBookableDate)
	entry.AbsentStartDate = strings.TrimSpace(entry.AbsentStartDate)
	entry.AbsentEndDate = strings.TrimSpace(entry.AbsentEndDate)
	entry.CoverWorkerName = strings.TrimSpace(entry.CoverWorkerName)
	entry.CoverStartDate = strings.TrimSpace(entry.CoverStartDate)
	entry.CoverEndDate = strings.TrimSpace(entry.CoverEndDate)
	entry.Note = strings.TrimSpace(entry.Note)
	if entry.CoverWorkerName != "" {
		if entry.CoverStartDate == "" {
			entry.CoverStartDate = entry.AbsentStartDate
		}
		if entry.CoverEndDate == "" {
			entry.CoverEndDate = entry.AbsentEndDate
		}
	}
}

func validateSalonRotaEntry(ctx context.Context, s *APIV1Service, entry *v1pb.SalonRotaEntry) error {
	normalizeSalonRotaEntry(entry)
	if entry.WorkerName == "" {
		return status.Errorf(codes.InvalidArgument, "specialist name is required")
	}
	if entry.AbsentStartDate == "" || entry.AbsentEndDate == "" {
		return status.Errorf(codes.InvalidArgument, "absence start and end dates are required")
	}
	if entry.AbsentStartDate > entry.AbsentEndDate {
		return status.Errorf(codes.InvalidArgument, "absence end date must be on or after start date")
	}
	if entry.LastBookableDate != "" && entry.LastBookableDate > entry.AbsentEndDate {
		return status.Errorf(codes.InvalidArgument, "last bookable date must be before or on absence end date")
	}
	if err := s.requireSalonWorkerDisplayName(ctx, entry.WorkerName); err != nil {
		return err
	}
	if entry.CoverWorkerName != "" {
		if err := s.requireSalonWorkerDisplayName(ctx, entry.CoverWorkerName); err != nil {
			return err
		}
		if entry.CoverStartDate == "" {
			return status.Errorf(codes.InvalidArgument, "cover start date is required when a cover specialist is set")
		}
		if entry.CoverEndDate == "" {
			return status.Errorf(codes.InvalidArgument, "cover end date is required when a cover specialist is set")
		}
		if entry.CoverStartDate > entry.CoverEndDate {
			return status.Errorf(codes.InvalidArgument, "cover end date must be on or after cover start date")
		}
	}
	return nil
}

func (s *APIV1Service) requireSalonWorkerDisplayName(ctx context.Context, displayName string) error {
	workers, err := s.Store.ListSalonCatalogWorkers(ctx)
	if err != nil {
		return status.Errorf(codes.Internal, "failed to list specialists: %v", err)
	}
	for _, worker := range workers {
		if worker.Name == displayName {
			return nil
		}
	}
	return status.Errorf(codes.InvalidArgument, "unknown specialist: %s", displayName)
}

// isSalonWorkerBookableOnDate reports whether the specialist accepts bookings on the given date (YYYY-MM-DD).
func (s *APIV1Service) isSalonWorkerBookableOnDate(ctx context.Context, workerName, date string) (bool, error) {
	if workerName == "" || date == "" {
		return true, nil
	}
	blocks, err := s.Store.ListSalonRotaEntries(ctx, &store.FindSalonRotaEntry{
		WorkerName:         &workerName,
		BlocksWorkerOnDate: &date,
	})
	if err != nil {
		return false, errors.Wrap(err, "list rota blocks")
	}
	return len(blocks) == 0, nil
}

// ListSalonRotaEntries lists leave and cover schedules for administrators.
func (s *APIV1Service) ListSalonRotaEntries(ctx context.Context, _ *v1pb.ListSalonRotaEntriesRequest) (*v1pb.ListSalonRotaEntriesResponse, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}
	entries, err := s.Store.ListSalonRotaEntries(ctx, &store.FindSalonRotaEntry{})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to list rota: %v", err)
	}
	result := make([]*v1pb.SalonRotaEntry, 0, len(entries))
	for _, item := range entries {
		result = append(result, convertSalonRotaFromStore(item))
	}
	return &v1pb.ListSalonRotaEntriesResponse{Entries: result}, nil
}

// CreateSalonRotaEntry adds a leave or cover schedule for administrators.
func (s *APIV1Service) CreateSalonRotaEntry(ctx context.Context, request *v1pb.CreateSalonRotaEntryRequest) (*v1pb.SalonRotaEntry, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}
	if request.Entry == nil {
		return nil, status.Errorf(codes.InvalidArgument, "entry is required")
	}
	if err := validateSalonRotaEntry(ctx, s, request.Entry); err != nil {
		return nil, err
	}
	uid := shortuuid.New()
	created, err := s.Store.CreateSalonRotaEntry(ctx, &store.SalonRotaEntry{
		UID:              uid,
		WorkerName:       request.Entry.WorkerName,
		LastBookableDate: request.Entry.LastBookableDate,
		AbsentStartDate:  request.Entry.AbsentStartDate,
		AbsentEndDate:    request.Entry.AbsentEndDate,
		CoverWorkerName:  request.Entry.CoverWorkerName,
		CoverStartDate:   request.Entry.CoverStartDate,
		CoverEndDate:     request.Entry.CoverEndDate,
		Note:             request.Entry.Note,
	})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to create rota: %v", err)
	}
	return convertSalonRotaFromStore(created), nil
}

// UpdateSalonRotaEntry updates a leave or cover schedule for administrators.
func (s *APIV1Service) UpdateSalonRotaEntry(ctx context.Context, request *v1pb.UpdateSalonRotaEntryRequest) (*v1pb.SalonRotaEntry, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}
	if request.Entry == nil {
		return nil, status.Errorf(codes.InvalidArgument, "entry is required")
	}
	uid, err := extractSalonRotaUIDFromName(request.Entry.Name)
	if err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "%v", err)
	}
	existing, err := s.Store.GetSalonRotaEntry(ctx, &store.FindSalonRotaEntry{UID: &uid})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get rota: %v", err)
	}
	if existing == nil {
		return nil, status.Errorf(codes.NotFound, "rota entry not found")
	}
	if err := validateSalonRotaEntry(ctx, s, request.Entry); err != nil {
		return nil, err
	}
	update := &store.UpdateSalonRotaEntry{
		UID:              uid,
		WorkerName:       &request.Entry.WorkerName,
		LastBookableDate: &request.Entry.LastBookableDate,
		AbsentStartDate:  &request.Entry.AbsentStartDate,
		AbsentEndDate:    &request.Entry.AbsentEndDate,
		CoverWorkerName:  &request.Entry.CoverWorkerName,
		CoverStartDate:   &request.Entry.CoverStartDate,
		CoverEndDate:     &request.Entry.CoverEndDate,
		Note:             &request.Entry.Note,
	}
	if err := s.Store.UpdateSalonRotaEntry(ctx, update); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to update rota: %v", err)
	}
	updated, err := s.Store.GetSalonRotaEntry(ctx, &store.FindSalonRotaEntry{UID: &uid})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get rota: %v", err)
	}
	return convertSalonRotaFromStore(updated), nil
}

// DeleteSalonRotaEntry archives a rota entry for administrators.
func (s *APIV1Service) DeleteSalonRotaEntry(ctx context.Context, request *v1pb.DeleteSalonRotaEntryRequest) (*emptypb.Empty, error) {
	if _, err := s.requireSalonAdmin(ctx); err != nil {
		return nil, err
	}
	uid, err := extractSalonRotaUIDFromName(request.Name)
	if err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "%v", err)
	}
	if err := s.Store.DeleteSalonRotaEntry(ctx, uid); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to delete rota: %v", err)
	}
	return &emptypb.Empty{}, nil
}
