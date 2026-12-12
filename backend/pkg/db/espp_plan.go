package db

import (
	"github.com/aws/aws-sdk-go/aws"
	"github.com/aws/aws-sdk-go/service/dynamodb"
	"github.com/aws/aws-sdk-go/service/dynamodb/dynamodbattribute"
	"github.com/aws/aws-sdk-go/service/dynamodb/dynamodbiface"
	"github.com/ljhurst/fife/pkg/models"
)

const (
	EsppPlansTableName = "fife-espp-plans"
)

// PutEsppPlan writes the whole plan, creating it or replacing the one with the same ID.
func PutEsppPlan(svc dynamodbiface.DynamoDBAPI, plan *models.EsppPlan) error {
	av, err := dynamodbattribute.MarshalMap(plan)
	if err != nil {
		return err
	}

	_, err = svc.PutItem(&dynamodb.PutItemInput{
		TableName: aws.String(EsppPlansTableName),
		Item:      av,
	})

	return err
}

func GetEsppPlan(svc dynamodbiface.DynamoDBAPI, id string) (*models.EsppPlan, error) {
	result, err := svc.GetItem(&dynamodb.GetItemInput{
		TableName: aws.String(EsppPlansTableName),
		Key: map[string]*dynamodb.AttributeValue{
			"id": {S: aws.String(id)},
		},
	})
	if err != nil {
		return nil, err
	}

	if result.Item == nil {
		return nil, nil
	}

	plan := &models.EsppPlan{}
	if err := dynamodbattribute.UnmarshalMap(result.Item, plan); err != nil {
		return nil, err
	}

	return plan, nil
}

func GetEsppPlansByUserID(svc dynamodbiface.DynamoDBAPI, userID string) ([]*models.EsppPlan, error) {
	result, err := svc.Query(&dynamodb.QueryInput{
		TableName: aws.String(EsppPlansTableName),
		IndexName: aws.String("userId-index"),
		KeyConditions: map[string]*dynamodb.Condition{
			"userId": {
				ComparisonOperator: aws.String("EQ"),
				AttributeValueList: []*dynamodb.AttributeValue{{S: aws.String(userID)}},
			},
		},
	})
	if err != nil {
		return nil, err
	}

	plans := []*models.EsppPlan{}
	if err := dynamodbattribute.UnmarshalListOfMaps(result.Items, &plans); err != nil {
		return nil, err
	}

	return plans, nil
}

func DeleteEsppPlan(svc dynamodbiface.DynamoDBAPI, id string) error {
	_, err := svc.DeleteItem(&dynamodb.DeleteItemInput{
		TableName: aws.String(EsppPlansTableName),
		Key: map[string]*dynamodb.AttributeValue{
			"id": {S: aws.String(id)},
		},
	})

	return err
}
