package models

import (
	"strings"

	"github.com/google/uuid"
	"github.com/ljhurst/fife/pkg/utils"
)

// Tax-qualified plans can't discount the stock by more than this.
const maxEsppDiscountRate = 0.15

type EsppPlanInput struct {
	UserID       string  `json:"userId" dynamodbav:"userId"`
	Name         string  `json:"name" dynamodbav:"name"`
	Symbol       string  `json:"symbol" dynamodbav:"symbol"`
	DiscountRate float64 `json:"discountRate" dynamodbav:"discountRate"`
	Lookback     bool    `json:"lookback" dynamodbav:"lookback"`
}

type EsppPlan struct {
	ID           string  `json:"id" dynamodbav:"id"`
	UserID       string  `json:"userId" dynamodbav:"userId"`
	Name         string  `json:"name" dynamodbav:"name"`
	Symbol       string  `json:"symbol" dynamodbav:"symbol"`
	DiscountRate float64 `json:"discountRate" dynamodbav:"discountRate"`
	Lookback     bool    `json:"lookback" dynamodbav:"lookback"`
	CreatedAt    string  `json:"createdAt" dynamodbav:"createdAt"`
	UpdatedAt    string  `json:"updatedAt" dynamodbav:"updatedAt"`
}

func NewEsppPlan(input EsppPlanInput) *EsppPlan {
	now := utils.GetCurrentTimeUTC()

	return &EsppPlan{
		ID:           uuid.New().String(),
		UserID:       input.UserID,
		Name:         strings.TrimSpace(input.Name),
		Symbol:       strings.TrimSpace(input.Symbol),
		DiscountRate: input.DiscountRate,
		Lookback:     input.Lookback,
		CreatedAt:    now,
		UpdatedAt:    now,
	}
}

func (p EsppPlanInput) IsValid() bool {
	return strings.TrimSpace(p.Name) != "" &&
		strings.TrimSpace(p.Symbol) != "" &&
		p.DiscountRate >= 0 &&
		p.DiscountRate <= maxEsppDiscountRate
}

// Apply returns the plan with the editable fields replaced by the input's.
func (p EsppPlan) Apply(input EsppPlanInput) *EsppPlan {
	p.Name = strings.TrimSpace(input.Name)
	p.Symbol = strings.TrimSpace(input.Symbol)
	p.DiscountRate = input.DiscountRate
	p.Lookback = input.Lookback
	p.UpdatedAt = utils.GetCurrentTimeUTC()

	return &p
}
