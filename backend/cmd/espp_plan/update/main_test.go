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
	valid := `{"name": "Nike", "symbol": "NKE", "discountRate": 0.1, "lookback": true}`
	own := &models.EsppPlan{ID: "plan1", UserID: "user123", Name: "Old"}

	testCases := []struct {
		name               string
		sub                string
		planID             string
		body               string
		plan               *models.EsppPlan
		getError           error
		putError           error
		expectedStatusCode int
		expectedBody       string
	}{
		{name: "updates own plan", sub: "user123", planID: "plan1", body: valid, plan: own, expectedStatusCode: 200, expectedBody: `"name":"Nike"`},
		{name: "missing subject", planID: "plan1", body: valid, expectedStatusCode: 401, expectedBody: "Unauthorized"},
		{name: "missing plan ID", sub: "user123", body: valid, expectedStatusCode: 400, expectedBody: "Missing path parameter: planId"},
		{name: "invalid plan", sub: "user123", planID: "plan1", body: `{}`, expectedStatusCode: 400, expectedBody: "Invalid request body"},
		{name: "not found", sub: "user123", planID: "plan1", body: valid, expectedStatusCode: 404, expectedBody: "ESPP plan not found"},
		{name: "another user's plan", sub: "intruder", planID: "plan1", body: valid, plan: own, expectedStatusCode: 403, expectedBody: "Forbidden"},
		{name: "read error", sub: "user123", planID: "plan1", body: valid, getError: errors.New("database error"), expectedStatusCode: 500, expectedBody: "Failed to update ESPP plan"},
		{name: "write error", sub: "user123", planID: "plan1", body: valid, plan: own, putError: errors.New("database error"), expectedStatusCode: 500, expectedBody: "Failed to update ESPP plan"},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			written := false
			handler := handlerWithDeps(
				func(svc dynamodbiface.DynamoDBAPI, id string) (*models.EsppPlan, error) {
					return tc.plan, tc.getError
				},
				func(svc dynamodbiface.DynamoDBAPI, plan *models.EsppPlan) error {
					written = true
					return tc.putError
				},
			)

			response, err := handler(context.Background(), requestWithSub(tc.sub, tc.planID, tc.body))

			assert.NoError(t, err)
			assert.Equal(t, tc.expectedStatusCode, response.StatusCode)
			assert.Contains(t, response.Body, tc.expectedBody)
			assert.Equal(t, tc.expectedStatusCode == 200 || tc.putError != nil, written)
		})
	}
}
