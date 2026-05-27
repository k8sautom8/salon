package store

import "context"

type SalonProfile struct {
	LocationName         string
	MapLatitude          float64
	MapLongitude         float64
	DestinationLatitude  float64
	DestinationLongitude float64
	ClosedWeekdays       []int32
}

type SalonCatalogService struct {
	ID              int32
	UID             string
	Name            string
	Price           string
	ImageURL        string
	DurationMinutes int32
	SortOrder       int32
}

type SalonCatalogWorker struct {
	ID       int32
	UID      string
	Name     string
	ImageURL string
	SortOrder int32
}

type SalonAppointment struct {
	ID              int32
	UID             string
	UserID          int32
	ServiceName     string
	ServicePrice    string
	WorkerName      string
	Slot            string
	DurationMinutes int32
	AppointmentDate string
	Status          string
	CreatedTs       int64
	UpdatedTs       int64
}

type SalonHoliday struct {
	ID          int32
	UID         string
	HolidayDate string
	Label       string
	CreatedTs   int64
	UpdatedTs   int64
}

type FindSalonHoliday struct {
	UID         *string
	HolidayDate *string
}

type FindSalonCatalogService struct {
	UID *string
}

type FindSalonCatalogWorker struct {
	UID *string
}

type FindSalonAppointment struct {
	ID              *int32
	UID             *string
	UserID          *int32
	AppointmentDate *string
	Slot            *string
	WorkerName      *string
	// ActiveOnly excludes cancelled appointments.
	ActiveOnly bool
}

type UpdateSalonAppointment struct {
	ID              int32
	Status          *string
	ServiceName     *string
	ServicePrice    *string
	WorkerName      *string
	Slot            *string
	DurationMinutes *int32
	AppointmentDate *string
}

type UpdateSalonCatalogService struct {
	UID              string
	Name             *string
	Price            *string
	ImageURL         *string
	DurationMinutes  *int32
	SortOrder        *int32
}

type UpdateSalonCatalogWorker struct {
	UID       string
	Name      *string
	ImageURL  *string
	SortOrder *int32
}

type SalonRotaEntry struct {
	ID               int32
	UID              string
	WorkerName       string
	LastBookableDate string
	AbsentStartDate  string
	AbsentEndDate    string
	CoverWorkerName  string
	CoverStartDate   string
	CoverEndDate     string
	Note             string
	CreatedTs        int64
	UpdatedTs        int64
}

type FindSalonRotaEntry struct {
	UID *string
	// WorkerName matches the absent specialist on the entry.
	WorkerName *string
	// BlocksWorkerOnDate returns entries that block bookings for WorkerName on this date (YYYY-MM-DD).
	BlocksWorkerOnDate *string
}

type UpdateSalonRotaEntry struct {
	UID              string
	WorkerName       *string
	LastBookableDate *string
	AbsentStartDate  *string
	AbsentEndDate    *string
	CoverWorkerName  *string
	CoverStartDate   *string
	CoverEndDate     *string
	Note             *string
}

func (s *Store) GetSalonProfile(ctx context.Context) (*SalonProfile, error) {
	return s.driver.GetSalonProfile(ctx)
}

func (s *Store) UpdateSalonProfile(ctx context.Context, profile *SalonProfile) (*SalonProfile, error) {
	return s.driver.UpdateSalonProfile(ctx, profile)
}

func (s *Store) ListSalonCatalogServices(ctx context.Context) ([]*SalonCatalogService, error) {
	return s.driver.ListSalonCatalogServices(ctx)
}

func (s *Store) ListSalonCatalogWorkers(ctx context.Context) ([]*SalonCatalogWorker, error) {
	return s.driver.ListSalonCatalogWorkers(ctx)
}

func (s *Store) GetSalonCatalogService(ctx context.Context, find *FindSalonCatalogService) (*SalonCatalogService, error) {
	return s.driver.GetSalonCatalogService(ctx, find)
}

func (s *Store) CreateSalonCatalogService(ctx context.Context, create *SalonCatalogService) (*SalonCatalogService, error) {
	return s.driver.CreateSalonCatalogService(ctx, create)
}

func (s *Store) UpdateSalonCatalogService(ctx context.Context, update *UpdateSalonCatalogService) error {
	return s.driver.UpdateSalonCatalogService(ctx, update)
}

func (s *Store) DeleteSalonCatalogService(ctx context.Context, uid string) error {
	return s.driver.DeleteSalonCatalogService(ctx, uid)
}

func (s *Store) GetSalonCatalogWorker(ctx context.Context, find *FindSalonCatalogWorker) (*SalonCatalogWorker, error) {
	return s.driver.GetSalonCatalogWorker(ctx, find)
}

func (s *Store) CreateSalonCatalogWorker(ctx context.Context, create *SalonCatalogWorker) (*SalonCatalogWorker, error) {
	return s.driver.CreateSalonCatalogWorker(ctx, create)
}

func (s *Store) UpdateSalonCatalogWorker(ctx context.Context, update *UpdateSalonCatalogWorker) error {
	return s.driver.UpdateSalonCatalogWorker(ctx, update)
}

func (s *Store) DeleteSalonCatalogWorker(ctx context.Context, uid string) error {
	return s.driver.DeleteSalonCatalogWorker(ctx, uid)
}

func (s *Store) NextSalonCatalogServiceSortOrder(ctx context.Context) (int32, error) {
	return s.driver.NextSalonCatalogServiceSortOrder(ctx)
}

func (s *Store) NextSalonCatalogWorkerSortOrder(ctx context.Context) (int32, error) {
	return s.driver.NextSalonCatalogWorkerSortOrder(ctx)
}

func (s *Store) ListSalonCatalogServicesForWorker(ctx context.Context, workerUID string) ([]*SalonCatalogService, error) {
	return s.driver.ListSalonCatalogServicesForWorker(ctx, workerUID)
}

func (s *Store) ListSalonWorkerServiceUIDs(ctx context.Context, workerUID string) ([]string, error) {
	return s.driver.ListSalonWorkerServiceUIDs(ctx, workerUID)
}

func (s *Store) SetSalonWorkerServices(ctx context.Context, workerUID string, serviceUIDs []string) error {
	return s.driver.SetSalonWorkerServices(ctx, workerUID, serviceUIDs)
}

func (s *Store) DeleteSalonWorkerServicesByWorker(ctx context.Context, workerUID string) error {
	return s.driver.DeleteSalonWorkerServicesByWorker(ctx, workerUID)
}

func (s *Store) DeleteSalonWorkerServicesByService(ctx context.Context, serviceUID string) error {
	return s.driver.DeleteSalonWorkerServicesByService(ctx, serviceUID)
}

func (s *Store) CreateSalonAppointment(ctx context.Context, create *SalonAppointment) (*SalonAppointment, error) {
	return s.driver.CreateSalonAppointment(ctx, create)
}

func (s *Store) ListSalonAppointments(ctx context.Context, find *FindSalonAppointment) ([]*SalonAppointment, error) {
	return s.driver.ListSalonAppointments(ctx, find)
}

func (s *Store) GetSalonAppointment(ctx context.Context, find *FindSalonAppointment) (*SalonAppointment, error) {
	return s.driver.GetSalonAppointment(ctx, find)
}

func (s *Store) UpdateSalonAppointment(ctx context.Context, update *UpdateSalonAppointment) error {
	return s.driver.UpdateSalonAppointment(ctx, update)
}

func (s *Store) ListSalonRotaEntries(ctx context.Context, find *FindSalonRotaEntry) ([]*SalonRotaEntry, error) {
	return s.driver.ListSalonRotaEntries(ctx, find)
}

func (s *Store) GetSalonRotaEntry(ctx context.Context, find *FindSalonRotaEntry) (*SalonRotaEntry, error) {
	return s.driver.GetSalonRotaEntry(ctx, find)
}

func (s *Store) CreateSalonRotaEntry(ctx context.Context, create *SalonRotaEntry) (*SalonRotaEntry, error) {
	return s.driver.CreateSalonRotaEntry(ctx, create)
}

func (s *Store) UpdateSalonRotaEntry(ctx context.Context, update *UpdateSalonRotaEntry) error {
	return s.driver.UpdateSalonRotaEntry(ctx, update)
}

func (s *Store) DeleteSalonRotaEntry(ctx context.Context, uid string) error {
	return s.driver.DeleteSalonRotaEntry(ctx, uid)
}

func (s *Store) ListSalonHolidays(ctx context.Context) ([]*SalonHoliday, error) {
	return s.driver.ListSalonHolidays(ctx)
}

func (s *Store) GetSalonHoliday(ctx context.Context, find *FindSalonHoliday) (*SalonHoliday, error) {
	return s.driver.GetSalonHoliday(ctx, find)
}

func (s *Store) CreateSalonHoliday(ctx context.Context, create *SalonHoliday) (*SalonHoliday, error) {
	return s.driver.CreateSalonHoliday(ctx, create)
}

func (s *Store) DeleteSalonHoliday(ctx context.Context, uid string) error {
	return s.driver.DeleteSalonHoliday(ctx, uid)
}
