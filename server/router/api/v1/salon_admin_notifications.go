package v1

import (
	"context"
	"fmt"
	"strings"

	v1pb "github.com/usememos/memos/proto/gen/api/v1"
	storepb "github.com/usememos/memos/proto/gen/store"
	"github.com/usememos/memos/store"
)

func (s *APIV1Service) notifySalonAdminsUserRegistered(ctx context.Context, newUser *store.User) {
	if newUser == nil || newUser.Role == store.RoleAdmin {
		return
	}
	s.notifySalonAdmins(ctx, newUser, storepb.InboxMessage_SALON_USER_REGISTERED, &storepb.InboxMessage_SalonEventPayload{
		CustomerDisplayName: salonUserDisplayName(newUser),
	})
}

func (s *APIV1Service) notifySalonAdminsAppointmentBooked(ctx context.Context, actor *store.User, appointment *store.SalonAppointment) {
	if actor == nil || appointment == nil {
		return
	}
	s.notifySalonAdmins(ctx, actor, storepb.InboxMessage_SALON_APPOINTMENT_BOOKED, salonEventPayloadFromAppointment(ctx, s.Store, appointment))
}

func (s *APIV1Service) notifySalonAdminsAppointmentCancelled(ctx context.Context, actor *store.User, appointment *store.SalonAppointment) {
	if actor == nil || appointment == nil {
		return
	}
	s.notifySalonAdmins(ctx, actor, storepb.InboxMessage_SALON_APPOINTMENT_CANCELLED, salonEventPayloadFromAppointment(ctx, s.Store, appointment))
}

func (s *APIV1Service) notifySalonAdmins(ctx context.Context, sender *store.User, messageType storepb.InboxMessage_Type, payload *storepb.InboxMessage_SalonEventPayload) {
	if sender == nil || payload == nil {
		return
	}
	adminRole := store.RoleAdmin
	admins, err := s.Store.ListUsers(ctx, &store.FindUser{Role: &adminRole})
	if err != nil {
		return
	}
	message := &storepb.InboxMessage{
		Type: messageType,
		Payload: &storepb.InboxMessage_SalonEvent{
			SalonEvent: payload,
		},
	}
	for _, admin := range admins {
		if admin == nil || admin.ID == sender.ID {
			continue
		}
		inbox, err := s.createInboxWithEmailNotification(ctx, &store.Inbox{
			SenderID:   sender.ID,
			ReceiverID: admin.ID,
			Status:     store.UNREAD,
			Message:    message,
		})
		if err != nil {
			continue
		}
		s.broadcastUserNotification(admin.ID)
		_ = inbox
	}
}

func (s *APIV1Service) broadcastUserNotification(receiverID int32) {
	if s.SSEHub == nil || receiverID == 0 {
		return
	}
	s.SSEHub.Broadcast(&SSEEvent{
		Type:       SSEEventNotificationCreated,
		ReceiverID: receiverID,
	})
}

func salonEventPayloadFromAppointment(ctx context.Context, st *store.Store, appointment *store.SalonAppointment) *storepb.InboxMessage_SalonEventPayload {
	payload := &storepb.InboxMessage_SalonEventPayload{
		AppointmentUid: appointment.UID,
		AppointmentDate: appointment.AppointmentDate,
		Slot:            appointment.Slot,
		ServiceName:     appointment.ServiceName,
		WorkerName:      appointment.WorkerName,
	}
	if st != nil && appointment.UserID != 0 {
		customer, err := st.GetUser(ctx, &store.FindUser{ID: &appointment.UserID})
		if err == nil && customer != nil {
			payload.CustomerDisplayName = salonUserDisplayName(customer)
		}
	}
	return payload
}

func salonUserDisplayName(user *store.User) string {
	if user == nil {
		return ""
	}
	if name := strings.TrimSpace(user.Nickname); name != "" {
		return name
	}
	return user.Username
}

func convertSalonInboxTypeToAPI(messageType storepb.InboxMessage_Type) v1pb.UserNotification_Type {
	switch messageType {
	case storepb.InboxMessage_SALON_USER_REGISTERED:
		return v1pb.UserNotification_SALON_USER_REGISTERED
	case storepb.InboxMessage_SALON_APPOINTMENT_BOOKED:
		return v1pb.UserNotification_SALON_APPOINTMENT_BOOKED
	case storepb.InboxMessage_SALON_APPOINTMENT_MODIFIED:
		return v1pb.UserNotification_SALON_APPOINTMENT_MODIFIED
	case storepb.InboxMessage_SALON_APPOINTMENT_CANCELLED:
		return v1pb.UserNotification_SALON_APPOINTMENT_CANCELLED
	default:
		return v1pb.UserNotification_TYPE_UNSPECIFIED
	}
}

func convertSalonEventNotificationPayload(message *storepb.InboxMessage, instanceURL string) *v1pb.UserNotification_SalonEventPayload {
	src := message.GetSalonEvent()
	if src == nil {
		return nil
	}
	return &v1pb.UserNotification_SalonEventPayload{
		AppointmentUid:      src.AppointmentUid,
		AppointmentDate:       src.AppointmentDate,
		Slot:                src.Slot,
		ServiceName:         src.ServiceName,
		WorkerName:          src.WorkerName,
		CustomerDisplayName: src.CustomerDisplayName,
		SettingsUrl:         salonAdminSettingsAppointmentsURL(instanceURL),
	}
}

func salonAdminSettingsAppointmentsURL(baseURL string) string {
	base := strings.TrimRight(strings.TrimSpace(baseURL), "/")
	if base == "" {
		return "/setting#salon-appointments"
	}
	return fmt.Sprintf("%s/setting#salon-appointments", base)
}
