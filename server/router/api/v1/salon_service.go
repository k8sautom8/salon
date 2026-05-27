package v1

import (
	"context"
	"fmt"
	"strings"
	"time"

	"github.com/lithammer/shortuuid/v4"
	"github.com/pkg/errors"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"
	"google.golang.org/protobuf/types/known/emptypb"
	"google.golang.org/protobuf/types/known/timestamppb"

	v1pb "github.com/usememos/memos/proto/gen/api/v1"
	"github.com/usememos/memos/store"
)

func constructSalonServiceName(uid string) string {
	return fmt.Sprintf("salon/services/%s", uid)
}

func constructSalonWorkerName(uid string) string {
	return fmt.Sprintf("salon/workers/%s", uid)
}

func constructAppointmentName(uid string) string {
	return fmt.Sprintf("salon/appointments/%s", uid)
}

func extractAppointmentUIDFromName(name string) (string, error) {
	parts := strings.Split(name, "/")
	if len(parts) != 3 || parts[0] != "salon" || parts[1] != "appointments" || parts[2] == "" {
		return "", errors.Errorf("invalid appointment name: %s", name)
	}
	return parts[2], nil
}

func convertSalonAppointmentFromStore(appointment *store.SalonAppointment) *v1pb.Appointment {
	return convertSalonAppointmentFromStoreWithCustomer(appointment, "", "", "", "")
}

func convertSalonAppointmentFromStoreWithCustomer(appointment *store.SalonAppointment, username, displayName, email, phone string) *v1pb.Appointment {
	return &v1pb.Appointment{
		Name:                 constructAppointmentName(appointment.UID),
		ServiceName:          appointment.ServiceName,
		ServicePrice:         appointment.ServicePrice,
		WorkerName:           appointment.WorkerName,
		Slot:                 appointment.Slot,
		DurationMinutes:      salonAppointmentDurationMinutes(appointment.DurationMinutes),
		Date:                 appointment.AppointmentDate,
		Status:               appointment.Status,
		CreateTime:           timestamppb.New(time.Unix(appointment.CreatedTs, 0)),
		CustomerUsername:     username,
		CustomerEmail:        email,
		CustomerDisplayName:  displayName,
		CustomerPhone:        phone,
	}
}

// GetSalonProfile returns salon location and map coordinates.
func (s *APIV1Service) GetSalonProfile(ctx context.Context, _ *v1pb.GetSalonProfileRequest) (*v1pb.SalonProfile, error) {
	profile, err := s.Store.GetSalonProfile(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get salon profile: %v", err)
	}
	return convertSalonProfileFromStore(profile), nil
}

// UpdateSalonProfile updates salon location and map coordinates for admins.
func (s *APIV1Service) UpdateSalonProfile(ctx context.Context, request *v1pb.UpdateSalonProfileRequest) (*v1pb.SalonProfile, error) {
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
	if request.Profile == nil {
		return nil, status.Errorf(codes.InvalidArgument, "profile is required")
	}
	if strings.TrimSpace(request.Profile.LocationName) == "" {
		return nil, status.Errorf(codes.InvalidArgument, "location name is required")
	}

	profile, err := s.Store.UpdateSalonProfile(ctx, &store.SalonProfile{
		LocationName:         strings.TrimSpace(request.Profile.LocationName),
		MapLatitude:          request.Profile.MapLatitude,
		MapLongitude:         request.Profile.MapLongitude,
		DestinationLatitude:  request.Profile.DestinationLatitude,
		DestinationLongitude: request.Profile.DestinationLongitude,
		ClosedWeekdays:       request.Profile.ClosedWeekdays,
	})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to update salon profile: %v", err)
	}
	return convertSalonProfileFromStore(profile), nil
}

func convertSalonProfileFromStore(profile *store.SalonProfile) *v1pb.SalonProfile {
	return &v1pb.SalonProfile{
		LocationName:         profile.LocationName,
		MapLatitude:          profile.MapLatitude,
		MapLongitude:         profile.MapLongitude,
		DestinationLatitude:  profile.DestinationLatitude,
		DestinationLongitude: profile.DestinationLongitude,
		ClosedWeekdays:       profile.ClosedWeekdays,
	}
}

// ListSalonServices lists bookable salon services.
func (s *APIV1Service) ListSalonServices(ctx context.Context, request *v1pb.ListSalonServicesRequest) (*v1pb.ListSalonServicesResponse, error) {
	var services []*store.SalonCatalogService
	var err error
	if request.WorkerName != "" {
		worker, lookupErr := s.salonWorkerByDisplayName(ctx, request.WorkerName)
		if lookupErr != nil {
			return nil, lookupErr
		}
		services, err = s.Store.ListSalonCatalogServicesForWorker(ctx, worker.UID)
	} else {
		services, err = s.Store.ListSalonCatalogServices(ctx)
	}
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to list services: %v", err)
	}
	result := make([]*v1pb.SalonServiceItem, 0, len(services))
	for _, item := range services {
		result = append(result, convertSalonServiceFromStore(item))
	}
	return &v1pb.ListSalonServicesResponse{Services: result}, nil
}

// ListSalonWorkers lists salon staff.
func (s *APIV1Service) ListSalonWorkers(ctx context.Context, request *v1pb.ListSalonWorkersRequest) (*v1pb.ListSalonWorkersResponse, error) {
	workers, err := s.Store.ListSalonCatalogWorkers(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to list workers: %v", err)
	}
	result := make([]*v1pb.SalonWorker, 0, len(workers))
	for _, item := range workers {
		bookable := true
		if request.Date != "" {
			open, err := s.isSalonOpenOnDate(ctx, request.Date)
			if err != nil {
				return nil, status.Errorf(codes.Internal, "failed to check salon schedule: %v", err)
			}
			if !open {
				bookable = false
			} else {
				bookable, err = s.isSalonWorkerBookableOnDate(ctx, item.Name, request.Date)
				if err != nil {
					return nil, status.Errorf(codes.Internal, "failed to check specialist availability: %v", err)
				}
			}
		}
		worker, err := s.convertSalonWorkerFromStoreWithServices(ctx, item, bookable)
		if err != nil {
			return nil, err
		}
		result = append(result, worker)
	}
	return &v1pb.ListSalonWorkersResponse{Workers: result}, nil
}

// ListSalonTimeSlots returns booking slots with availability for the requested date.
func (s *APIV1Service) ListSalonTimeSlots(ctx context.Context, request *v1pb.ListSalonTimeSlotsRequest) (*v1pb.ListSalonTimeSlotsResponse, error) {
	adminRelaxed := false
	if request.AdminRelaxed {
		user, err := s.fetchCurrentUser(ctx)
		if err != nil {
			return nil, status.Errorf(codes.Internal, "failed to get user")
		}
		if user == nil || user.Role != store.RoleAdmin {
			return nil, status.Errorf(codes.PermissionDenied, "permission denied")
		}
		adminRelaxed = true
	}

	periodID := strings.TrimSpace(request.Period)
	if !adminRelaxed {
		if periodID == "" {
			return nil, status.Errorf(codes.InvalidArgument, "period is required (morning, afternoon, or evening)")
		}
		var err error
		periodID, err = normalizeSalonPeriod(periodID)
		if err != nil {
			return nil, err
		}
	} else if periodID != "" {
		var err error
		periodID, err = normalizeSalonPeriod(periodID)
		if err != nil {
			return nil, err
		}
	}

	unavailable := func(labels []string) *v1pb.ListSalonTimeSlotsResponse {
		slots := make([]*v1pb.TimeSlot, 0, len(labels))
		for _, label := range labels {
			slots = append(slots, &v1pb.TimeSlot{Label: label, Available: false})
		}
		return &v1pb.ListSalonTimeSlotsResponse{Slots: slots}
	}

	if request.Date != "" {
		open, err := s.isSalonOpenOnDate(ctx, request.Date)
		if err != nil {
			return nil, status.Errorf(codes.Internal, "failed to check salon schedule: %v", err)
		}
		if !open {
			labels, _ := salonAllSlotLabelsFullDay(request.Date, salonDefaultDuration)
			return unavailable(labels), nil
		}
	}
	if request.WorkerName != "" && request.Date != "" {
		bookable, err := s.isSalonWorkerBookableOnDate(ctx, request.WorkerName, request.Date)
		if err != nil {
			return nil, status.Errorf(codes.Internal, "failed to check specialist availability: %v", err)
		}
		if !bookable {
			var labels []string
			if adminRelaxed {
				labels, _ = salonAdminSlotLabels(request.Date, salonDefaultDuration, periodID)
			} else {
				labels, _ = salonCustomerSlotLabels(request.Date, salonDefaultDuration, periodID)
			}
			return unavailable(labels), nil
		}
	}

	durationMinutes, err := s.salonServiceDurationForBooking(ctx, request.ServiceName, 0)
	if err != nil {
		return nil, err
	}

	var candidateLabels []string
	if adminRelaxed {
		candidateLabels, err = salonAdminSlotLabels(request.Date, durationMinutes, periodID)
	} else {
		candidateLabels, err = salonCustomerSlotLabels(request.Date, durationMinutes, periodID)
	}
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to list bookable slots: %v", err)
	}

	now := time.Now()
	slots := make([]*v1pb.TimeSlot, 0, len(candidateLabels))
	for _, label := range candidateLabels {
		available := request.Date != "" && request.WorkerName != ""
		if available && periodID != "" && !salonSlotWithinPeriod(request.Date, label, durationMinutes, periodID) {
			available = false
		}
		if available && !salonSlotFitsBusinessHours(request.Date, label, durationMinutes) {
			available = false
		}
		if available {
			blocked, err := s.isSalonWorkerSlotBlocked(ctx, request.Date, label, request.WorkerName, durationMinutes, 0)
			if err != nil {
				return nil, status.Errorf(codes.Internal, "failed to check slot availability: %v", err)
			}
			available = !blocked
		}
		if available && !adminRelaxed {
			available = isSalonSlotOpenForBooking(request.Date, label, now)
		}
		slots = append(slots, &v1pb.TimeSlot{
			Label:     label,
			Available: available,
		})
	}
	return &v1pb.ListSalonTimeSlotsResponse{Slots: slots}, nil
}

// CreateAppointment books an appointment for the signed-in user, or for another user when called by an admin.
func (s *APIV1Service) CreateAppointment(ctx context.Context, request *v1pb.CreateAppointmentRequest) (*v1pb.Appointment, error) {
	currentUser, err := s.fetchCurrentUser(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get user")
	}
	if currentUser == nil {
		return nil, status.Errorf(codes.Unauthenticated, "user not authenticated")
	}
	if request.Appointment == nil {
		return nil, status.Errorf(codes.InvalidArgument, "appointment is required")
	}
	if request.Appointment.ServiceName == "" || request.Appointment.Slot == "" || request.Appointment.Date == "" {
		return nil, status.Errorf(codes.InvalidArgument, "service, slot, and date are required")
	}
	if strings.TrimSpace(request.Appointment.WorkerName) == "" {
		return nil, status.Errorf(codes.InvalidArgument, "specialist is required")
	}

	bookForUser := currentUser
	if request.Customer != "" {
		if currentUser.Role != store.RoleAdmin {
			return nil, status.Errorf(codes.PermissionDenied, "permission denied")
		}
		customer, err := ResolveUserByName(ctx, s.Store, request.Customer)
		if err != nil {
			return nil, status.Errorf(codes.InvalidArgument, "invalid customer: %v", err)
		}
		if customer == nil {
			return nil, status.Errorf(codes.NotFound, "customer not found")
		}
		if customer.RowStatus != store.Normal {
			return nil, status.Errorf(codes.FailedPrecondition, "customer account is not active")
		}
		bookForUser = customer
	}

	workerName := strings.TrimSpace(request.Appointment.WorkerName)
	open, err := s.isSalonOpenOnDate(ctx, request.Appointment.Date)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to check salon schedule: %v", err)
	}
	if !open {
		return nil, status.Errorf(codes.FailedPrecondition, "salon is closed on this date")
	}
	bookable, err := s.isSalonWorkerBookableOnDate(ctx, workerName, request.Appointment.Date)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to check specialist availability: %v", err)
	}
	if !bookable {
		return nil, status.Errorf(codes.FailedPrecondition, "specialist is not available on this date")
	}
	offersService, err := s.salonWorkerOffersService(ctx, workerName, request.Appointment.ServiceName)
	if err != nil {
		return nil, err
	}
	if !offersService {
		return nil, status.Errorf(codes.FailedPrecondition, "specialist does not offer this service")
	}

	durationMinutes, err := s.salonServiceDurationForBooking(ctx, request.Appointment.ServiceName, request.Appointment.DurationMinutes)
	if err != nil {
		return nil, err
	}
	if !salonSlotFitsBusinessHours(request.Appointment.Date, request.Appointment.Slot, durationMinutes) {
		return nil, status.Errorf(codes.FailedPrecondition, "time slot is outside salon hours for this service duration")
	}
	blocked, err := s.isSalonWorkerSlotBlocked(ctx, request.Appointment.Date, request.Appointment.Slot, workerName, durationMinutes, 0)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to check slot availability: %v", err)
	}
	if blocked {
		return nil, status.Errorf(codes.FailedPrecondition, "time slot is already booked")
	}
	if !isSalonDateBookable(request.Appointment.Date, time.Now()) {
		return nil, status.Errorf(codes.FailedPrecondition, "cannot book appointments in the past")
	}
	isAdminBooking := request.Customer != "" || currentUser.Role == store.RoleAdmin
	if !isAdminBooking {
		if !isSalonSlotOpenForBooking(request.Appointment.Date, request.Appointment.Slot, time.Now()) {
			return nil, status.Errorf(codes.FailedPrecondition, "this time slot is no longer available; choose a time at least 15 minutes from now (IST)")
		}
	}

	appointment, err := s.Store.CreateSalonAppointment(ctx, &store.SalonAppointment{
		UID:             shortuuid.New(),
		UserID:          bookForUser.ID,
		ServiceName:     request.Appointment.ServiceName,
		ServicePrice:    request.Appointment.ServicePrice,
		WorkerName:      workerName,
		Slot:            request.Appointment.Slot,
		DurationMinutes: durationMinutes,
		AppointmentDate: request.Appointment.Date,
		Status:          "confirmed",
	})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to create appointment: %v", err)
	}
	if !isAdminBooking {
		s.notifySalonAdminsAppointmentBooked(ctx, currentUser, appointment)
	}
	return convertSalonAppointmentFromStoreWithCustomer(
		appointment,
		bookForUser.Username,
		bookForUser.Nickname,
		bookForUser.Email,
		bookForUser.Phone,
	), nil
}

// ListAppointments lists appointments for the signed-in user.
func (s *APIV1Service) ListAppointments(ctx context.Context, _ *v1pb.ListAppointmentsRequest) (*v1pb.ListAppointmentsResponse, error) {
	user, err := s.fetchCurrentUser(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get user")
	}
	if user == nil {
		return nil, status.Errorf(codes.Unauthenticated, "user not authenticated")
	}

	appointments, err := s.Store.ListSalonAppointments(ctx, &store.FindSalonAppointment{UserID: &user.ID})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to list appointments: %v", err)
	}
	result := make([]*v1pb.Appointment, 0, len(appointments))
	for _, item := range appointments {
		result = append(result, convertSalonAppointmentFromStore(item))
	}
	return &v1pb.ListAppointmentsResponse{Appointments: result}, nil
}

// ListAllAppointments lists every appointment for administrators.
func (s *APIV1Service) ListAllAppointments(ctx context.Context, _ *v1pb.ListAllAppointmentsRequest) (*v1pb.ListAppointmentsResponse, error) {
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

	appointments, err := s.Store.ListSalonAppointments(ctx, &store.FindSalonAppointment{})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to list appointments: %v", err)
	}

	userCache := map[int32]*store.User{}
	result := make([]*v1pb.Appointment, 0, len(appointments))
	for _, item := range appointments {
		cachedUser, ok := userCache[item.UserID]
		if !ok {
			cachedUser, err = s.Store.GetUser(ctx, &store.FindUser{ID: &item.UserID})
			if err != nil {
				return nil, status.Errorf(codes.Internal, "failed to get user: %v", err)
			}
			userCache[item.UserID] = cachedUser
		}
		username, displayName, email, phone := "", "", "", ""
		if cachedUser != nil {
			username = cachedUser.Username
			displayName = cachedUser.Nickname
			email = cachedUser.Email
			phone = cachedUser.Phone
		}
		result = append(result, convertSalonAppointmentFromStoreWithCustomer(item, username, displayName, email, phone))
	}
	return &v1pb.ListAppointmentsResponse{Appointments: result}, nil
}

// UpdateAppointment updates any appointment (admin only).
func (s *APIV1Service) UpdateAppointment(ctx context.Context, request *v1pb.UpdateAppointmentRequest) (*v1pb.Appointment, error) {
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
	if request.Appointment == nil {
		return nil, status.Errorf(codes.InvalidArgument, "appointment is required")
	}

	uid, err := extractAppointmentUIDFromName(request.Appointment.Name)
	if err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "%v", err)
	}
	existing, err := s.Store.GetSalonAppointment(ctx, &store.FindSalonAppointment{UID: &uid})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get appointment: %v", err)
	}
	if existing == nil {
		return nil, status.Errorf(codes.NotFound, "appointment not found")
	}

	date := request.Appointment.Date
	if date == "" {
		date = existing.AppointmentDate
	}
	slot := request.Appointment.Slot
	if slot == "" {
		slot = existing.Slot
	}
	serviceName := request.Appointment.ServiceName
	if serviceName == "" {
		serviceName = existing.ServiceName
	}
	servicePrice := request.Appointment.ServicePrice
	if servicePrice == "" {
		servicePrice = existing.ServicePrice
	}
	statusValue := request.Appointment.Status
	if statusValue == "" {
		statusValue = existing.Status
	}
	workerName := request.Appointment.WorkerName
	if workerName == "" {
		workerName = existing.WorkerName
	}

	durationMinutes := existing.DurationMinutes
	if request.Appointment.DurationMinutes > 0 {
		durationMinutes = normalizeSalonServiceDuration(request.Appointment.DurationMinutes)
	} else if statusValue != "cancelled" {
		var err error
		durationMinutes, err = s.salonServiceDurationForBooking(ctx, serviceName, 0)
		if err != nil {
			return nil, err
		}
	}

	if statusValue != "cancelled" {
		open, err := s.isSalonOpenOnDate(ctx, date)
		if err != nil {
			return nil, status.Errorf(codes.Internal, "failed to check salon schedule: %v", err)
		}
		if !open {
			return nil, status.Errorf(codes.FailedPrecondition, "salon is closed on this date")
		}
		bookable, err := s.isSalonWorkerBookableOnDate(ctx, workerName, date)
		if err != nil {
			return nil, status.Errorf(codes.Internal, "failed to check specialist availability: %v", err)
		}
		if !bookable {
			return nil, status.Errorf(codes.FailedPrecondition, "specialist is not available on this date")
		}
		offersService, err := s.salonWorkerOffersService(ctx, workerName, serviceName)
		if err != nil {
			return nil, err
		}
		if !offersService {
			return nil, status.Errorf(codes.FailedPrecondition, "specialist does not offer this service")
		}
		if !salonSlotFitsBusinessHours(date, slot, durationMinutes) {
			return nil, status.Errorf(codes.FailedPrecondition, "time slot is outside salon hours for this service duration")
		}
		blocked, err := s.isSalonWorkerSlotBlocked(ctx, date, slot, workerName, durationMinutes, existing.ID)
		if err != nil {
			return nil, status.Errorf(codes.Internal, "failed to check slot availability: %v", err)
		}
		if blocked {
			return nil, status.Errorf(codes.FailedPrecondition, "time slot is already booked")
		}
	}

	update := &store.UpdateSalonAppointment{
		ID:              existing.ID,
		ServiceName:     &serviceName,
		ServicePrice:    &servicePrice,
		WorkerName:      &workerName,
		Slot:            &slot,
		DurationMinutes: &durationMinutes,
		AppointmentDate: &date,
		Status:          &statusValue,
	}
	if err := s.Store.UpdateSalonAppointment(ctx, update); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to update appointment: %v", err)
	}

	updated, err := s.Store.GetSalonAppointment(ctx, &store.FindSalonAppointment{ID: &existing.ID})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get appointment: %v", err)
	}
	return convertSalonAppointmentFromStore(updated), nil
}

// CancelAppointment cancels an appointment owned by the current user or any appointment for admins.
func (s *APIV1Service) CancelAppointment(ctx context.Context, request *v1pb.CancelAppointmentRequest) (*emptypb.Empty, error) {
	user, err := s.fetchCurrentUser(ctx)
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get user")
	}
	if user == nil {
		return nil, status.Errorf(codes.Unauthenticated, "user not authenticated")
	}

	uid, err := extractAppointmentUIDFromName(request.Name)
	if err != nil {
		return nil, status.Errorf(codes.InvalidArgument, "%v", err)
	}
	appointment, err := s.Store.GetSalonAppointment(ctx, &store.FindSalonAppointment{UID: &uid})
	if err != nil {
		return nil, status.Errorf(codes.Internal, "failed to get appointment: %v", err)
	}
	if appointment == nil {
		return nil, status.Errorf(codes.NotFound, "appointment not found")
	}
	if appointment.UserID != user.ID && user.Role != store.RoleAdmin {
		return nil, status.Errorf(codes.PermissionDenied, "permission denied")
	}

	cancelled := "cancelled"
	if err := s.Store.UpdateSalonAppointment(ctx, &store.UpdateSalonAppointment{
		ID:     appointment.ID,
		Status: &cancelled,
	}); err != nil {
		return nil, status.Errorf(codes.Internal, "failed to cancel appointment: %v", err)
	}
	if user.Role != store.RoleAdmin && appointment.UserID == user.ID {
		s.notifySalonAdminsAppointmentCancelled(ctx, user, appointment)
	}
	return &emptypb.Empty{}, nil
}
