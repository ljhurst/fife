package models

import (
	"testing"

	"github.com/stretchr/testify/assert"
)

func TestEsppPlanInputIsValid(t *testing.T) {
	valid := EsppPlanInput{Name: "Nike", Symbol: "NKE", DiscountRate: 0.15}

	testCases := []struct {
		name     string
		change   func(input *EsppPlanInput)
		expected bool
	}{
		{name: "maximum discount", change: func(*EsppPlanInput) {}, expected: true},
		{name: "no discount", change: func(i *EsppPlanInput) { i.DiscountRate = 0 }, expected: true},
		{name: "discount over the maximum", change: func(i *EsppPlanInput) { i.DiscountRate = 0.16 }},
		{name: "negative discount", change: func(i *EsppPlanInput) { i.DiscountRate = -0.01 }},
		{name: "blank name", change: func(i *EsppPlanInput) { i.Name = "  " }},
		{name: "missing symbol", change: func(i *EsppPlanInput) { i.Symbol = "" }},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			input := valid
			tc.change(&input)

			assert.Equal(t, tc.expected, input.IsValid())
		})
	}
}

func TestEsppPlanApply(t *testing.T) {
	plan := EsppPlan{ID: "plan1", UserID: "user123", Name: "Old", DiscountRate: 0.15, Lookback: true, CreatedAt: "then"}

	updated := plan.Apply(EsppPlanInput{UserID: "someone-else", Name: "New", Symbol: "NEW", DiscountRate: 0.1})

	assert.Equal(t, "plan1", updated.ID)
	assert.Equal(t, "user123", updated.UserID)
	assert.Equal(t, "then", updated.CreatedAt)
	assert.NotEmpty(t, updated.UpdatedAt)
	assert.Equal(t, "New", updated.Name)
	assert.Equal(t, "NEW", updated.Symbol)
	assert.Equal(t, 0.1, updated.DiscountRate)
	assert.False(t, updated.Lookback)
	assert.Equal(t, "Old", plan.Name)
}

func TestEsppPlanTrimsText(t *testing.T) {
	input := EsppPlanInput{Name: " Nike ", Symbol: "NKE "}

	for _, plan := range []*EsppPlan{NewEsppPlan(input), EsppPlan{}.Apply(input)} {
		assert.Equal(t, "Nike", plan.Name)
		assert.Equal(t, "NKE", plan.Symbol)
	}
}
