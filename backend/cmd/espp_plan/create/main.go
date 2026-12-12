package main

import (
	"context"
	"encoding/json"
	"log/slog"
	"os"

	"github.com/aws/aws-lambda-go/events"
	"github.com/aws/aws-lambda-go/lambda"
	"github.com/aws/aws-sdk-go/aws"
	"github.com/aws/aws-sdk-go/aws/session"
	"github.com/aws/aws-sdk-go/service/dynamodb"
	"github.com/aws/aws-sdk-go/service/dynamodb/dynamodbiface"

	"github.com/ljhurst/fife/pkg/auth"
	"github.com/ljhurst/fife/pkg/db"
	"github.com/ljhurst/fife/pkg/models"
	"github.com/ljhurst/fife/pkg/utils"
)

type putEsppPlanFunc func(svc dynamodbiface.DynamoDBAPI, plan *models.EsppPlan) error

func handlerWithDeps(putEsppPlanFn putEsppPlanFunc) func(ctx context.Context, request events.APIGatewayV2HTTPRequest) (events.APIGatewayV2HTTPResponse, error) {
	return func(ctx context.Context, request events.APIGatewayV2HTTPRequest) (events.APIGatewayV2HTTPResponse, error) {
		userID, err := auth.Subject(request)
		if err != nil {
			return utils.UnauthorizedError()
		}

		var input models.EsppPlanInput
		if err := json.Unmarshal([]byte(request.Body), &input); err != nil || !input.IsValid() {
			return utils.InvalidRequestBodyError()
		}
		input.UserID = userID

		sess := session.Must(session.NewSession())
		svc := dynamodb.New(sess, aws.NewConfig().WithRegion(os.Getenv("AWS_REGION")))

		plan := models.NewEsppPlan(input)
		if err := putEsppPlanFn(svc, plan); err != nil {
			slog.Error("Failed to create ESPP plan", slog.Any("error", err))
			return utils.APIResponse(500, map[string]string{"error": "Failed to create ESPP plan"})
		}

		return utils.APIResponse(201, plan)
	}
}

func handler(ctx context.Context, request events.APIGatewayV2HTTPRequest) (events.APIGatewayV2HTTPResponse, error) {
	handlerWithInjectedDeps := handlerWithDeps(db.PutEsppPlan)
	return handlerWithInjectedDeps(ctx, request)
}

func main() {
	lambda.Start(handler)
}
