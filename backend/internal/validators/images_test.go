package validators

import (
	"strings"
	"testing"

	"ecommerce-backend/internal/models"
)

func TestValidateCategoryIcon(t *testing.T) {
	ok := []string{
		"fa-solid fa-laptop",
		"",
		"http://localhost:8080/uploads/1/0123456789abcdef0123456789abcdef.webp",
		"https://encrypted-tbn0.gstatic.com/images?q=tbn:" + strings.Repeat("A", 300), // long web links fit
	}
	for _, icon := range ok {
		in := models.CategoryInput{Name: "Phones", Icon: icon}
		if f := fields(t, ValidateCategory(&in)); f["icon"] != "" {
			t.Errorf("icon %.40q: unexpected error %q", icon, f["icon"])
		}
	}
	bad := []string{
		"javascript://alert(1)",                      // a URL, but not http(s)
		"https://x.com/" + strings.Repeat("a", 2048), // too long
		strings.Repeat("fa-x ", 30),                  // a class list over 100 characters
	}
	for _, icon := range bad {
		in := models.CategoryInput{Name: "Phones", Icon: icon}
		if f := fields(t, ValidateCategory(&in)); f["icon"] == "" {
			t.Errorf("icon %.40q: expected an error", icon)
		}
	}
}

func TestValidateAdminUserPhoto(t *testing.T) {
	base := func(photo *string) models.AdminUserInput {
		return models.AdminUserInput{FirstName: "Sara", LastName: "Ali", Email: "sara@example.com", ProfileImageURL: photo}
	}
	str := func(s string) *string { return &s }

	// Omitted keeps the photo; "" (even with spaces) removes it and stays "".
	for _, photo := range []*string{nil, str("  "), str("https://cdn.example.com/a.jpg")} {
		in := base(photo)
		if f := fields(t, ValidateAdminUser(&in, false)); len(f) != 0 {
			t.Errorf("photo %v: unexpected errors %v", photo, f)
		}
	}
	in := base(str("  "))
	_ = ValidateAdminUser(&in, false)
	if in.ProfileImageURL == nil || *in.ProfileImageURL != "" {
		t.Errorf(`blank photo must become "" (remove), got %v`, in.ProfileImageURL)
	}

	in = base(str("not a url"))
	if f := fields(t, ValidateAdminUser(&in, false)); f["profile_image_url"] == "" {
		t.Error("expected an error for a photo that is not a URL")
	}
}
