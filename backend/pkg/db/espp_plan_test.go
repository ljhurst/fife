package db

import (
	"errors"
	"testing"

	"github.com/aws/aws-sdk-go/aws"
	"github.com/aws/aws-sdk-go/service/dynamodb"
	"github.com/aws/aws-sdk-go/service/dynamodb/dynamodbiface"
	"github.com/ljhurst/fife/pkg/models"
	"github.com/stretchr/testify/assert"
)

type mockEsppPlanDynamoDBClient struct {
	dynamodbiface.DynamoDBAPI
	items map[string]map[string]*dynamodb.AttributeValue
	err   error
}

func (m *mockEsppPlanDynamoDBClient) PutItem(input *dynamodb.PutItemInput) (*dynamodb.PutItemOutput, error) {
	if m.err != nil || *input.TableName != EsppPlansTableName {
		return nil, errors.New("put failed")
	}

	m.items[*input.Item["id"].S] = input.Item

	return &dynamodb.PutItemOutput{}, nil
}

func (m *mockEsppPlanDynamoDBClient) GetItem(input *dynamodb.GetItemInput) (*dynamodb.GetItemOutput, error) {
	if m.err != nil || *input.TableName != EsppPlansTableName {
		return nil, errors.New("get failed")
	}

	return &dynamodb.GetItemOutput{Item: m.items[*input.Key["id"].S]}, nil
}

func (m *mockEsppPlanDynamoDBClient) Query(input *dynamodb.QueryInput) (*dynamodb.QueryOutput, error) {
	if m.err != nil || *input.TableName != EsppPlansTableName || *input.IndexName != "userId-index" {
		return nil, errors.New("query failed")
	}

	userID := *input.KeyConditions["userId"].AttributeValueList[0].S
	output := &dynamodb.QueryOutput{}
	for _, item := range m.items {
		if aws.StringValue(item["userId"].S) == userID {
			output.Items = append(output.Items, item)
		}
	}

	return output, nil
}

func (m *mockEsppPlanDynamoDBClient) DeleteItem(input *dynamodb.DeleteItemInput) (*dynamodb.DeleteItemOutput, error) {
	if m.err != nil || *input.TableName != EsppPlansTableName {
		return nil, errors.New("delete failed")
	}

	delete(m.items, *input.Key["id"].S)

	return &dynamodb.DeleteItemOutput{}, nil
}

func newMockEsppPlanClient() *mockEsppPlanDynamoDBClient {
	return &mockEsppPlanDynamoDBClient{items: map[string]map[string]*dynamodb.AttributeValue{}}
}

func TestEsppPlanRoundTrip(t *testing.T) {
	svc := newMockEsppPlanClient()
	plan := &models.EsppPlan{ID: "plan1", UserID: "user123", Name: "NKE", Symbol: "NKE", DiscountRate: 0.15}

	assert.NoError(t, PutEsppPlan(svc, plan))

	stored, err := GetEsppPlan(svc, "plan1")
	assert.NoError(t, err)
	assert.Equal(t, plan, stored)

	listed, err := GetEsppPlansByUserID(svc, "user123")
	assert.NoError(t, err)
	assert.Equal(t, []*models.EsppPlan{plan}, listed)

	others, err := GetEsppPlansByUserID(svc, "someone-else")
	assert.NoError(t, err)
	assert.Equal(t, []*models.EsppPlan{}, others)

	assert.NoError(t, DeleteEsppPlan(svc, "plan1"))

	deleted, err := GetEsppPlan(svc, "plan1")
	assert.NoError(t, err)
	assert.Nil(t, deleted)
}

func TestEsppPlanErrors(t *testing.T) {
	svc := newMockEsppPlanClient()
	svc.err = errors.New("dynamodb error")

	assert.Error(t, PutEsppPlan(svc, &models.EsppPlan{ID: "plan1"}))
	assert.Error(t, DeleteEsppPlan(svc, "plan1"))

	plan, err := GetEsppPlan(svc, "plan1")
	assert.Error(t, err)
	assert.Nil(t, plan)

	plans, err := GetEsppPlansByUserID(svc, "user123")
	assert.Error(t, err)
	assert.Nil(t, plans)
}
