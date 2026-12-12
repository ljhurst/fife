package main

import (
	"context"
	"encoding/json"
	"errors"
	"testing"

	"github.com/aws/aws-lambda-go/events"
	"github.com/aws/aws-sdk-go/service/dynamodb/dynamodbiface"
	"github.com/ljhurst/fife/pkg/models"
	"github.com/stretchr/testify/assert"
)

func requestWithSub(sub, body string) events.APIGatewayV2HTTPRequest {
	request := events.APIGatewayV2HTTPRequest{Body: body}
	if sub != "" {
		request.RequestContext.Authorizer = &events.APIGatewayV2HTTPRequestContextAuthorizerDescription{
			JWT: &events.APIGatewayV2HTTPRequestContextAuthorizerJWTDescription{
				Claims: map[string]string{"sub": sub},
			},
		}
	}
	return request
}

func noPlanLookup(t *testing.T) getEsppPlanFunc {
	return func(svc dynamodbiface.DynamoDBAPI, id string) (*models.EsppPlan, error) {
		t.Fatalf("unexpected plan lookup: %s", id)
		return nil, nil
	}
}

func ownPlan(svc dynamodbiface.DynamoDBAPI, id string) (*models.EsppPlan, error) {
	return &models.EsppPlan{ID: id, UserID: "user123"}, nil
}

func TestHandlerWithPlan(t *testing.T) {
	testCases := []struct {
		name               string
		plan               *models.EsppPlan
		planError          error
		expectedStatusCode int
	}{
		{name: "own plan", plan: &models.EsppPlan{ID: "plan1", UserID: "user123"}, expectedStatusCode: 201},
		{name: "missing plan", expectedStatusCode: 400},
		{name: "another user's plan", plan: &models.EsppPlan{ID: "plan1", UserID: "someone-else"}, expectedStatusCode: 400},
		{name: "lookup error", planError: errors.New("database error"), expectedStatusCode: 500},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			var created *models.EsppLot
			handler := handlerWithDeps(
				func(svc dynamodbiface.DynamoDBAPI, id string) (*models.EsppPlan, error) {
					return tc.plan, tc.planError
				},
				func(svc dynamodbiface.DynamoDBAPI, lot models.EsppLotInput) (*models.EsppLot, error) {
					created = models.NewEsppLot(lot)
					return created, nil
				},
			)

			response, err := handler(context.Background(), requestWithSub("user123", `{"planId": "plan1"}`))

			assert.NoError(t, err)
			assert.Equal(t, tc.expectedStatusCode, response.StatusCode)
			if tc.expectedStatusCode == 201 {
				assert.Equal(t, "plan1", created.PlanID)
			} else {
				assert.Nil(t, created)
			}
		})
	}
}

func TestHandler(t *testing.T) {
	testCases := []struct {
		name                 string
		request              events.APIGatewayV2HTTPRequest
		mockLot              *models.EsppLotInput
		mockError            error
		expectedStatusCode   int
		expectedBodyContains string
	}{
		{
			name: "successful creation",
			request: requestWithSub("user123", `{
				"grantDate": "2023-01-01",
				"purchaseDate": "2023-06-30",
				"offerStartPrice": 100.0,
				"offerEndPrice": 120.0,
				"purchasePrice": 85.0,
				"shares": 10.0,
				"planId": "plan1"
			}`),
			mockLot: &models.EsppLotInput{
				UserID:          "user123",
				GrantDate:       "2023-01-01",
				PurchaseDate:    "2023-06-30",
				OfferStartPrice: 100.0,
				OfferEndPrice:   120.0,
				PurchasePrice:   85.0,
				Shares:          10.0,
				PlanID:          "plan1",
			},
			mockError:            nil,
			expectedStatusCode:   201,
			expectedBodyContains: `"userId":"user123"`,
		},
		{
			name:                 "missing subject",
			request:              requestWithSub("", `{}`),
			mockLot:              nil,
			mockError:            nil,
			expectedStatusCode:   401,
			expectedBodyContains: `"error":"Unauthorized"`,
		},
		{
			name:                 "no plan",
			request:              requestWithSub("user123", `{"shares": 10.0}`),
			expectedStatusCode:   400,
			expectedBodyContains: `"error":"Invalid request body"`,
		},
		{
			name:                 "invalid request body",
			request:              requestWithSub("user123", `{invalid json}`),
			mockLot:              nil,
			mockError:            nil,
			expectedStatusCode:   400,
			expectedBodyContains: `"error":"Invalid request body"`,
		},
		{
			name: "database error",
			request: requestWithSub("user123", `{
				"grantDate": "2023-01-01",
				"purchaseDate": "2023-06-30",
				"offerStartPrice": 100.0,
				"offerEndPrice": 120.0,
				"purchasePrice": 85.0,
				"shares": 10.0,
				"planId": "plan1"
			}`),
			mockLot:              nil,
			mockError:            errors.New("database error"),
			expectedStatusCode:   500,
			expectedBodyContains: `"error":"Failed to create ESPP lot"`,
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			mockCreateEsppLot := func(svc dynamodbiface.DynamoDBAPI, lot models.EsppLotInput) (*models.EsppLot, error) {
				if tc.mockError != nil {
					return nil, tc.mockError
				}

				return models.NewEsppLot(lot), nil
			}

			getPlan := noPlanLookup(t)
			if tc.expectedStatusCode == 201 || tc.expectedStatusCode == 500 {
				getPlan = ownPlan
			}

			handler := handlerWithDeps(getPlan, mockCreateEsppLot)
			response, err := handler(context.Background(), tc.request)

			assert.NoError(t, err)
			assert.Equal(t, tc.expectedStatusCode, response.StatusCode)
			assert.Contains(t, response.Body, tc.expectedBodyContains)

			// For successful creation, verify the response contains a valid JSON object
			if tc.expectedStatusCode == 201 {
				var responseBody map[string]interface{}
				err := json.Unmarshal([]byte(response.Body), &responseBody)
				assert.NoError(t, err)
				assert.NotEmpty(t, responseBody["id"])
				assert.NotEmpty(t, responseBody["createdAt"])
			}
		})
	}
}
