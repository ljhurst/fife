package db

import (
	"errors"
	"testing"

	"github.com/aws/aws-sdk-go/aws"
	"github.com/aws/aws-sdk-go/service/dynamodb"
	"github.com/aws/aws-sdk-go/service/dynamodb/dynamodbattribute"
	"github.com/aws/aws-sdk-go/service/dynamodb/dynamodbiface"
	"github.com/ljhurst/fife/pkg/models"
	"github.com/stretchr/testify/assert"
)

type mockDynamoDBClient struct {
	dynamodbiface.DynamoDBAPI
	getItemOutput    *dynamodb.GetItemOutput
	getItemError     error
	updateItemOutput *dynamodb.UpdateItemOutput
	updateItemError  error
	updateItemInput  *dynamodb.UpdateItemInput
}

func (m *mockDynamoDBClient) GetItem(input *dynamodb.GetItemInput) (*dynamodb.GetItemOutput, error) {
	if *input.TableName != TableName {
		return nil, errors.New("incorrect table name")
	}

	userID, ok := input.Key["userId"]
	if !ok || userID.S == nil {
		return nil, errors.New("missing or invalid userId key")
	}

	return m.getItemOutput, m.getItemError
}

func (m *mockDynamoDBClient) UpdateItem(input *dynamodb.UpdateItemInput) (*dynamodb.UpdateItemOutput, error) {
	if *input.TableName != TableName {
		return nil, errors.New("incorrect table name")
	}

	userID, ok := input.Key["userId"]
	if !ok || userID.S == nil {
		return nil, errors.New("missing or invalid userId key")
	}

	m.updateItemInput = input

	return m.updateItemOutput, m.updateItemError
}

func TestGetUser(t *testing.T) {
	testCases := []struct {
		name          string
		userID        string
		mockOutput    *dynamodb.GetItemOutput
		mockError     error
		expectedUser  *models.User
		expectedError bool
	}{
		{
			name:   "Success",
			userID: "user123",
			mockOutput: &dynamodb.GetItemOutput{
				Item: map[string]*dynamodb.AttributeValue{
					"userId": {S: aws.String("user123")},
					"settings": {M: map[string]*dynamodb.AttributeValue{
						"finance": {M: map[string]*dynamodb.AttributeValue{
							"annualSalary": {N: aws.String("100000")},
							"paySchedule":  {S: aws.String("biweekly")},
						}},
					}},
					"createdAt": {S: aws.String("2023-01-01T00:00:00Z")},
					"updatedAt": {S: aws.String("2023-01-02T00:00:00Z")},
				},
			},
			mockError: nil,
			expectedUser: &models.User{
				UserID: "user123",
				Settings: models.UserSettings{
					Finance: &models.UserFinanceSettings{
						AnnualSalary: 100000,
						PaySchedule:  "biweekly",
					},
				},
				CreatedAt: "2023-01-01T00:00:00Z",
				UpdatedAt: "2023-01-02T00:00:00Z",
			},
			expectedError: false,
		},
		{
			name:          "User Not Found",
			userID:        "nonexistent",
			mockOutput:    &dynamodb.GetItemOutput{Item: nil},
			mockError:     nil,
			expectedUser:  nil,
			expectedError: false,
		},
		{
			name:          "DynamoDB Error",
			userID:        "user123",
			mockOutput:    nil,
			mockError:     errors.New("dynamodb error"),
			expectedUser:  nil,
			expectedError: true,
		},
		{
			name:   "Unmarshal Error",
			userID: "user123",
			mockOutput: &dynamodb.GetItemOutput{
				Item: map[string]*dynamodb.AttributeValue{
					"userId": {S: aws.String("user123")},
					"settings": {M: map[string]*dynamodb.AttributeValue{
						"finance": {M: map[string]*dynamodb.AttributeValue{
							"annualSalary": {S: aws.String("invalid")},
						}},
					}},
				},
			},
			mockError:     nil,
			expectedUser:  nil,
			expectedError: true,
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			mockSvc := &mockDynamoDBClient{
				getItemOutput: tc.mockOutput,
				getItemError:  tc.mockError,
			}

			user, err := GetUser(mockSvc, tc.userID)

			if tc.expectedError {
				assert.Error(t, err)
			} else {
				assert.NoError(t, err)
			}
			assert.Equal(t, tc.expectedUser, user)
		})
	}
}

func TestUpdateUserSettings(t *testing.T) {
	testCases := []struct {
		name          string
		userID        string
		settings      models.UserSettings
		mockOutput    *dynamodb.UpdateItemOutput
		mockError     error
		expectedUser  *models.User
		expectedError bool
	}{
		{
			name:   "Success",
			userID: "user123",
			settings: models.UserSettings{
				Finance: &models.UserFinanceSettings{
					AnnualSalary: 120000,
					PaySchedule:  "semimonthly-15-last",
				},
			},
			mockOutput: &dynamodb.UpdateItemOutput{
				Attributes: map[string]*dynamodb.AttributeValue{
					"userId": {S: aws.String("user123")},
					"settings": {M: map[string]*dynamodb.AttributeValue{
						"finance": {M: map[string]*dynamodb.AttributeValue{
							"annualSalary": {N: aws.String("120000")},
							"paySchedule":  {S: aws.String("semimonthly-15-last")},
						}},
					}},
					"createdAt": {S: aws.String("2023-01-01T00:00:00Z")},
					"updatedAt": {S: aws.String("2023-07-03T12:00:00Z")},
				},
			},
			mockError: nil,
			expectedUser: &models.User{
				UserID: "user123",
				Settings: models.UserSettings{
					Finance: &models.UserFinanceSettings{
						AnnualSalary: 120000,
						PaySchedule:  "semimonthly-15-last",
					},
				},
				CreatedAt: "2023-01-01T00:00:00Z",
				UpdatedAt: "2023-07-03T12:00:00Z",
			},
			expectedError: false,
		},
		{
			name:   "DynamoDB Error",
			userID: "user123",
			settings: models.UserSettings{
				Finance: &models.UserFinanceSettings{
					AnnualSalary: 120000,
					PaySchedule:  "semimonthly-15-last",
				},
			},
			mockOutput:    nil,
			mockError:     errors.New("dynamodb error"),
			expectedUser:  nil,
			expectedError: true,
		},
		{
			name:   "Unmarshal Error",
			userID: "user123",
			settings: models.UserSettings{
				Finance: &models.UserFinanceSettings{
					AnnualSalary: 120000,
					PaySchedule:  "semimonthly-15-last",
				},
			},
			mockOutput: &dynamodb.UpdateItemOutput{
				Attributes: map[string]*dynamodb.AttributeValue{
					"userId": {S: aws.String("user123")},
					"settings": {M: map[string]*dynamodb.AttributeValue{
						"finance": {M: map[string]*dynamodb.AttributeValue{
							"annualSalary": {S: aws.String("invalid")},
						}},
					}},
				},
			},
			mockError:     nil,
			expectedUser:  nil,
			expectedError: true,
		},
	}

	for _, tc := range testCases {
		t.Run(tc.name, func(t *testing.T) {
			mockSvc := &mockDynamoDBClient{
				getItemOutput:    &dynamodb.GetItemOutput{},
				updateItemOutput: tc.mockOutput,
				updateItemError:  tc.mockError,
			}

			user, err := UpdateUserSettings(mockSvc, tc.userID, tc.settings)

			if tc.expectedError {
				assert.Error(t, err)
			} else {
				assert.NoError(t, err)
			}
			assert.Equal(t, tc.expectedUser, user)
		})
	}
}

func TestUpdateUserSettingsKeepsOtherSections(t *testing.T) {
	mockSvc := &mockDynamoDBClient{
		getItemOutput: &dynamodb.GetItemOutput{
			Item: map[string]*dynamodb.AttributeValue{
				"userId": {S: aws.String("user123")},
				"settings": {M: map[string]*dynamodb.AttributeValue{
					"finance": {M: map[string]*dynamodb.AttributeValue{
						"annualSalary": {N: aws.String("100000")},
						"paySchedule":  {S: aws.String("biweekly")},
					}},
				}},
			},
		},
		updateItemOutput: &dynamodb.UpdateItemOutput{},
	}

	_, err := UpdateUserSettings(mockSvc, "user123", models.UserSettings{
		Tax: &models.UserTaxSettings{FederalOrdinary: 0.32},
	})

	assert.NoError(t, err)

	written := map[string]models.UserSettings{}
	for _, value := range mockSvc.updateItemInput.ExpressionAttributeValues {
		if value.M != nil {
			settings := models.UserSettings{}
			assert.NoError(t, dynamodbattribute.UnmarshalMap(value.M, &settings))
			written["settings"] = settings
		}
	}

	assert.Equal(t, models.UserSettings{
		Finance: &models.UserFinanceSettings{AnnualSalary: 100000, PaySchedule: "biweekly"},
		Tax:     &models.UserTaxSettings{FederalOrdinary: 0.32},
	}, written["settings"])
}
