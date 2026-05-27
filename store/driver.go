package store

import (
	"context"
	"database/sql"
)

// Driver is an interface for store driver.
// It contains all methods that store database driver should implement.
type Driver interface {
	GetDB() *sql.DB
	Close() error

	IsInitialized(ctx context.Context) (bool, error)

	// GetDatabaseSize returns the database size in bytes, or -1 if unavailable.
	// A non-nil error indicates a hard failure; -1 with nil error means the
	// driver cannot report a size from the underlying database.
	GetDatabaseSize(ctx context.Context) (int64, error)

	// Attachment model related methods.
	CreateAttachment(ctx context.Context, create *Attachment) (*Attachment, error)
	ListAttachments(ctx context.Context, find *FindAttachment) ([]*Attachment, error)
	UpdateAttachment(ctx context.Context, update *UpdateAttachment) error
	DeleteAttachment(ctx context.Context, delete *DeleteAttachment) error
	DeleteAttachments(ctx context.Context, deletes []*DeleteAttachment) error

	// Memo model related methods.
	CreateMemo(ctx context.Context, create *Memo) (*Memo, error)
	ListMemos(ctx context.Context, find *FindMemo) ([]*Memo, error)
	UpdateMemo(ctx context.Context, update *UpdateMemo) error
	DeleteMemo(ctx context.Context, delete *DeleteMemo) error

	// MemoRelation model related methods.
	UpsertMemoRelation(ctx context.Context, create *MemoRelation) (*MemoRelation, error)
	ListMemoRelations(ctx context.Context, find *FindMemoRelation) ([]*MemoRelation, error)
	DeleteMemoRelation(ctx context.Context, delete *DeleteMemoRelation) error

	// InstanceSetting model related methods.
	UpsertInstanceSetting(ctx context.Context, upsert *InstanceSetting) (*InstanceSetting, error)
	ListInstanceSettings(ctx context.Context, find *FindInstanceSetting) ([]*InstanceSetting, error)
	DeleteInstanceSetting(ctx context.Context, delete *DeleteInstanceSetting) error

	// User model related methods.
	CreateUser(ctx context.Context, create *User) (*User, error)
	UpdateUser(ctx context.Context, update *UpdateUser) (*User, error)
	ListUsers(ctx context.Context, find *FindUser) ([]*User, error)
	DeleteUser(ctx context.Context, delete *DeleteUser) (*DeleteUserResult, error)

	// UserSetting model related methods.
	UpsertUserSetting(ctx context.Context, upsert *UserSetting) (*UserSetting, error)
	ListUserSettings(ctx context.Context, find *FindUserSetting) ([]*UserSetting, error)
	DeleteUserSettings(ctx context.Context, delete *DeleteUserSetting) error
	GetUserByPATHash(ctx context.Context, tokenHash string) (*PATQueryResult, error)

	// IdentityProvider model related methods.
	CreateIdentityProvider(ctx context.Context, create *IdentityProvider) (*IdentityProvider, error)
	ListIdentityProviders(ctx context.Context, find *FindIdentityProvider) ([]*IdentityProvider, error)
	UpdateIdentityProvider(ctx context.Context, update *UpdateIdentityProvider) (*IdentityProvider, error)
	DeleteIdentityProvider(ctx context.Context, delete *DeleteIdentityProvider) error

	// Inbox model related methods.
	CreateInbox(ctx context.Context, create *Inbox) (*Inbox, error)
	ListInboxes(ctx context.Context, find *FindInbox) ([]*Inbox, error)
	UpdateInbox(ctx context.Context, update *UpdateInbox) (*Inbox, error)
	DeleteInbox(ctx context.Context, delete *DeleteInbox) error

	// Reaction model related methods.
	UpsertReaction(ctx context.Context, create *Reaction) (*Reaction, error)
	ListReactions(ctx context.Context, find *FindReaction) ([]*Reaction, error)
	GetReaction(ctx context.Context, find *FindReaction) (*Reaction, error)
	DeleteReaction(ctx context.Context, delete *DeleteReaction) error

	// MemoShare model related methods.
	CreateMemoShare(ctx context.Context, create *MemoShare) (*MemoShare, error)
	ListMemoShares(ctx context.Context, find *FindMemoShare) ([]*MemoShare, error)
	GetMemoShare(ctx context.Context, find *FindMemoShare) (*MemoShare, error)
	DeleteMemoShare(ctx context.Context, delete *DeleteMemoShare) error

	// UserIdentity model related methods.
	CreateUserIdentity(ctx context.Context, create *UserIdentity) (*UserIdentity, error)
	ListUserIdentities(ctx context.Context, find *FindUserIdentity) ([]*UserIdentity, error)
	DeleteUserIdentities(ctx context.Context, delete *DeleteUserIdentity) error

	// Salon booking related methods.
	GetSalonProfile(ctx context.Context) (*SalonProfile, error)
	UpdateSalonProfile(ctx context.Context, profile *SalonProfile) (*SalonProfile, error)
	ListSalonCatalogServices(ctx context.Context) ([]*SalonCatalogService, error)
	GetSalonCatalogService(ctx context.Context, find *FindSalonCatalogService) (*SalonCatalogService, error)
	CreateSalonCatalogService(ctx context.Context, create *SalonCatalogService) (*SalonCatalogService, error)
	UpdateSalonCatalogService(ctx context.Context, update *UpdateSalonCatalogService) error
	DeleteSalonCatalogService(ctx context.Context, uid string) error
	NextSalonCatalogServiceSortOrder(ctx context.Context) (int32, error)
	ListSalonCatalogWorkers(ctx context.Context) ([]*SalonCatalogWorker, error)
	GetSalonCatalogWorker(ctx context.Context, find *FindSalonCatalogWorker) (*SalonCatalogWorker, error)
	CreateSalonCatalogWorker(ctx context.Context, create *SalonCatalogWorker) (*SalonCatalogWorker, error)
	UpdateSalonCatalogWorker(ctx context.Context, update *UpdateSalonCatalogWorker) error
	DeleteSalonCatalogWorker(ctx context.Context, uid string) error
	NextSalonCatalogWorkerSortOrder(ctx context.Context) (int32, error)
	ListSalonCatalogServicesForWorker(ctx context.Context, workerUID string) ([]*SalonCatalogService, error)
	ListSalonWorkerServiceUIDs(ctx context.Context, workerUID string) ([]string, error)
	SetSalonWorkerServices(ctx context.Context, workerUID string, serviceUIDs []string) error
	DeleteSalonWorkerServicesByWorker(ctx context.Context, workerUID string) error
	DeleteSalonWorkerServicesByService(ctx context.Context, serviceUID string) error
	CreateSalonAppointment(ctx context.Context, create *SalonAppointment) (*SalonAppointment, error)
	ListSalonAppointments(ctx context.Context, find *FindSalonAppointment) ([]*SalonAppointment, error)
	GetSalonAppointment(ctx context.Context, find *FindSalonAppointment) (*SalonAppointment, error)
	UpdateSalonAppointment(ctx context.Context, update *UpdateSalonAppointment) error
	ListSalonRotaEntries(ctx context.Context, find *FindSalonRotaEntry) ([]*SalonRotaEntry, error)
	GetSalonRotaEntry(ctx context.Context, find *FindSalonRotaEntry) (*SalonRotaEntry, error)
	CreateSalonRotaEntry(ctx context.Context, create *SalonRotaEntry) (*SalonRotaEntry, error)
	UpdateSalonRotaEntry(ctx context.Context, update *UpdateSalonRotaEntry) error
	DeleteSalonRotaEntry(ctx context.Context, uid string) error
	ListSalonHolidays(ctx context.Context) ([]*SalonHoliday, error)
	GetSalonHoliday(ctx context.Context, find *FindSalonHoliday) (*SalonHoliday, error)
	CreateSalonHoliday(ctx context.Context, create *SalonHoliday) (*SalonHoliday, error)
	DeleteSalonHoliday(ctx context.Context, uid string) error
}
