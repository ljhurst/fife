package main

import (
	"context"
	"errors"
	"testing"

	"github.com/aws/aws-lambda-go/events"
	"github.com/aws/aws-sdk-go/service/dynamodb/dynamodbiface"
	"github.com/ljhurst/fife/pkg/models"
	"github.com/stretchr/testify/assert"
)

func requestWithSub(sub, planID, body string) events.APIGatewayV2HTTPRequest {
	request := events.APIGatewayV2HTTPRequest{Body: body, PathParameters: map[string]string{"planId": planID}}
	if sub != "" {
		request.RequestContext.Authorizer = &events.APIGatewayV2HTTPRequestContextAuthorizerDescription{
			JWT: &events.APIGatewayV2HTTPRequestContextAuthorizerJWTDescription{
				Claims: map[string]string{"sub": sub},
			},
		}
	}
	return request
}

func TestHandler(t *testing.T) {
	own := &models.EsppPlan{ID: "plan1", UserID: "user123"}

	testCases := []struct {
		name               string
		sub                string
		planID             string
		plan               *models.EsppPlan
		lots               []*models.EsppLot
		getError           error
		lotsError          error
		deleteError        error
		expectedStatusCode int
		expectedBody       string
	}{
		{name: "deletes a plan with no lots", sub: "user123", planID: "plan1", plan: own, lots: []*models.EsppLot{{PlanID: "plan2"}, {}}, expectedStatusCode: 200, expectedBody: "deleted successfully"},
		{name: "plan has lots", sub: "user123", planID: "plan1", plan: own, lots: []*models.EsppLot{{PlanID: "plan1"}}, expectedStatusCode: 409, expectedBody: "ESPP plan has lots"},
		{name: "missing subject", planID: "plan1", expectedStatusCode: 401, expectedBody: "Unauthorized"},
		{name: "missing plan ID", sub: "user123", expectedStatusCode: 400, expectedBody: "Missing path parameter: planId"},
		{name: "not found", sub: "user123", planID: "plan1", expectedStatusCode: 404, expectedBody: "ESPP plan not found"},
		{name: "another user's plan", sub: "intruder", planID: "plan1", plan: own, expectedStatusCode: 403, expectedBody: "Forbidden"},
		{name: "plan read error", sub: "user123", planID: "plan1", getError: errors.New("database error"), expectedStatusCode: 500, expectedBody: "Failed to delete ESPP plan"},
		{name: "lot read error", sub: "user123", planID: "plan1", plan: own, lotsError: errors.New("database error"), expectedStatusCode: 500, expectedBody: "Failed to delete ESPP plan"},
		{name: "delete error", sub: "user123", planID: "plan1", plan: own, deleteError: errors.New("database error"), expectedStatusCode: 500, expectedBody: "Failed to delete ESPP plan"},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			deleted := false
			handler := handlerWithDeps(
				func(svc dynamodbiface.DynamoDBAPI, id string) (*models.EsppPlan, error) {
					return tc.plan, tc.getError
				},
				func(svc dynamodbiface.DynamoDBAPI, userID string) ([]*models.EsppLot, error) {
					return tc.lots, tc.lotsError
				},
				func(svc dynamodbiface.DynamoDBAPI, id string) error {
					deleted = true
					return tc.deleteError
				},
			)

			response, err := handler(context.Background(), requestWithSub(tc.sub, tc.planID, ""))

			assert.NoError(t, err)
			assert.Equal(t, tc.expectedStatusCode, response.StatusCode)
			assert.Contains(t, response.Body, tc.expectedBody)
			assert.Equal(t, tc.expectedStatusCode == 200 || tc.deleteError != nil, deleted)
		})
	}
}
