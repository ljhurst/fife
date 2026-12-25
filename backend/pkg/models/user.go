package models

import (
	"encoding/json"
	"errors"
	"slices"
)

var paySchedules = []string{"weekly", "biweekly", "semimonthly-15-last", "semimonthly-1-15", "monthly"}

type UserFinanceSettings struct {
	AnnualSalary float64 `json:"annualSalary" dynamodbav:"annualSalary"`
	PaySchedule  string  `json:"paySchedule" dynamodbav:"paySchedule"`
}

// UserTaxSettings holds tax rates as fractions, so 24% is 0.24.
type UserTaxSettings struct {
	FederalOrdinary float64 `json:"federalOrdinary" dynamodbav:"federalOrdinary"`
	FederalLongTerm float64 `json:"federalLongTerm" dynamodbav:"federalLongTerm"`
	State           float64 `json:"state" dynamodbav:"state"`
	Local           float64 `json:"local" dynamodbav:"local"`
}

type UserSettings struct {
	Finance *UserFinanceSettings `json:"finance,omitempty" dynamodbav:"finance,omitempty"`
	Tax     *UserTaxSettings     `json:"tax,omitempty" dynamodbav:"tax,omitempty"`
}

type User struct {
	UserID    string       `json:"userId" dynamodbav:"userId"`
	Settings  UserSettings `json:"settings" dynamodbav:"settings"`
	CreatedAt string       `json:"createdAt" dynamodbav:"createdAt"`
	UpdatedAt string       `json:"updatedAt" dynamodbav:"updatedAt"`
}

// UnmarshalJSON rejects a missing rate, which would otherwise be saved as no tax.
func (t *UserTaxSettings) UnmarshalJSON(data []byte) error {
	var rates struct {
		FederalOrdinary *float64 `json:"federalOrdinary"`
		FederalLongTerm *float64 `json:"federalLongTerm"`
		State           *float64 `json:"state"`
		Local           *float64 `json:"local"`
	}
	if err := json.Unmarshal(data, &rates); err != nil {
		return err
	}

	if rates.FederalOrdinary == nil || rates.FederalLongTerm == nil || rates.State == nil || rates.Local == nil {
		return errors.New("every tax rate is required")
	}

	*t = UserTaxSettings{
		FederalOrdinary: *rates.FederalOrdinary,
		FederalLongTerm: *rates.FederalLongTerm,
		State:           *rates.State,
		Local:           *rates.Local,
	}

	return nil
}

// IsValid reports whether there is at least one section and each one given is usable.
func (s UserSettings) IsValid() bool {
	if s.Finance == nil && s.Tax == nil {
		return false
	}

	return (s.Finance == nil || s.Finance.HasKnownPaySchedule()) &&
		(s.Tax == nil || s.Tax.hasFractionalRates())
}

// Merge returns the settings with each section in the update replacing its counterpart.
func (s UserSettings) Merge(update UserSettings) UserSettings {
	if update.Finance != nil {
		s.Finance = update.Finance
	}

	if update.Tax != nil {
		s.Tax = update.Tax
	}

	return s
}

func (f UserFinanceSettings) HasKnownPaySchedule() bool {
	return slices.Contains(paySchedules, f.PaySchedule)
}

func (t UserTaxSettings) hasFractionalRates() bool {
	rates := []float64{t.FederalOrdinary, t.FederalLongTerm, t.State, t.Local}

	return !slices.ContainsFunc(rates, func(rate float64) bool { return rate < 0 || rate > 1 })
}
