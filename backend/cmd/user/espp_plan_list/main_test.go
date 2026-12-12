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

func requestWithSub(sub string) events.APIGatewayV2HTTPRequest {
	request := events.APIGatewayV2HTTPRequest{}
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
	testCases := []struct {
		name               string
		sub                string
		plans              []*models.EsppPlan
		listError          error
		expectedStatusCode int
		expectedBody       string
	}{
		{name: "lists the caller's plans", sub: "user123", plans: []*models.EsppPlan{{ID: "plan1", UserID: "user123"}}, expectedStatusCode: 200, expectedBody: `"id":"plan1"`},
		{name: "no plans", sub: "user123", plans: []*models.EsppPlan{}, expectedStatusCode: 200, expectedBody: `[]`},
		{name: "database error", sub: "user123", listError: errors.New("database error"), expectedStatusCode: 500, expectedBody: "Failed to retrieve ESPP plans"},
		{name: "missing subject", expectedStatusCode: 401, expectedBody: "Unauthorized"},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			handler := handlerWithDeps(func(svc dynamodbiface.DynamoDBAPI, userID string) ([]*models.EsppPlan, error) {
				assert.Equal(t, tc.sub, userID)
				return tc.plans, tc.listError
			})

			response, err := handler(context.Background(), requestWithSub(tc.sub))

			assert.NoError(t, err)
			assert.Equal(t, tc.expectedStatusCode, response.StatusCode)
			assert.Contains(t, response.Body, tc.expectedBody)
		})
	}
}
