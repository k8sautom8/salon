package v1

import (
	"context"
	"net/url"
	"strings"

	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/status"

	storepb "github.com/usememos/memos/proto/gen/store"
)

// effectiveInstanceURL returns the public site URL: general setting first, then server startup profile.
func (s *APIV1Service) effectiveInstanceURL(ctx context.Context) string {
	general, err := s.Store.GetInstanceGeneralSetting(ctx)
	if err == nil && general != nil {
		if normalized := normalizeInstanceURLString(general.GetInstanceUrl()); normalized != "" {
			return normalized
		}
	}
	if s.Profile != nil {
		return normalizeInstanceURLString(s.Profile.InstanceURL)
	}
	return ""
}

func normalizeInstanceURLString(raw string) string {
	return strings.TrimRight(strings.TrimSpace(raw), "/")
}

func validateInstanceURLString(raw string) error {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return nil
	}
	parsed, err := url.Parse(trimmed)
	if err != nil {
		return status.Errorf(codes.InvalidArgument, "instance URL is not a valid URL")
	}
	if parsed.Scheme != "http" && parsed.Scheme != "https" {
		return status.Errorf(codes.InvalidArgument, "instance URL must start with http:// or https://")
	}
	if parsed.Host == "" {
		return status.Errorf(codes.InvalidArgument, "instance URL must include a host")
	}
	return nil
}

func validateGeneralSettingInstanceURL(setting *storepb.InstanceGeneralSetting) error {
	if setting == nil {
		return nil
	}
	return validateInstanceURLString(setting.GetInstanceUrl())
}
