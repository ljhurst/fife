package models

import "slices"

var paySchedules = []string{"weekly", "biweekly", "semimonthly-15-last", "semimonthly-1-15", "monthly"}

type UserFinanceSettings struct {
	AnnualSalary float64 `json:"annualSalary" dynamodbav:"annualSalary"`
	PaySchedule  string  `json:"paySchedule" dynamodbav:"paySchedule"`
}

type UserSettings struct {
	Finance UserFinanceSettings `json:"finance" dynamodbav:"finance"`
}

type User struct {
	UserID    string       `json:"userId" dynamodbav:"userId"`
	Settings  UserSettings `json:"settings" dynamodbav:"settings"`
	CreatedAt string       `json:"createdAt" dynamodbav:"createdAt"`
	UpdatedAt string       `json:"updatedAt" dynamodbav:"updatedAt"`
}

func (f UserFinanceSettings) HasKnownPaySchedule() bool {
	return slices.Contains(paySchedules, f.PaySchedule)
}
