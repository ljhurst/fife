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

	testCases := []struct {
		name               string
		sub                string
		body               string
		putError           error
		expectedStatusCode int
		expectedBody       string
	}{
		{name: "creates for the caller", sub: "user123", body: valid, expectedStatusCode: 201, expectedBody: `"userId":"user123"`},
		{name: "missing subject", body: valid, expectedStatusCode: 401, expectedBody: "Unauthorized"},
		{name: "malformed body", sub: "user123", body: `{`, expectedStatusCode: 400, expectedBody: "Invalid request body"},
		{name: "invalid plan", sub: "user123", body: `{"name": "Nike"}`, expectedStatusCode: 400, expectedBody: "Invalid request body"},
		{name: "database error", sub: "user123", body: valid, putError: errors.New("database error"), expectedStatusCode: 500, expectedBody: "Failed to create ESPP plan"},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			handler := handlerWithDeps(func(svc dynamodbiface.DynamoDBAPI, plan *models.EsppPlan) error {
				return tc.putError
			})

			response, err := handler(context.Background(), requestWithSub(tc.sub, "", tc.body))

			assert.NoError(t, err)
			assert.Equal(t, tc.expectedStatusCode, response.StatusCode)
			assert.Contains(t, response.Body, tc.expectedBody)
		})
	}
}
