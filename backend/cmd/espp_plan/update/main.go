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
	"github.com/ljhurst/fife/pkg/constants"
	"github.com/ljhurst/fife/pkg/db"
	"github.com/ljhurst/fife/pkg/models"
	"github.com/ljhurst/fife/pkg/utils"
)

type getEsppPlanFunc func(svc dynamodbiface.DynamoDBAPI, id string) (*models.EsppPlan, error)
type putEsppPlanFunc func(svc dynamodbiface.DynamoDBAPI, plan *models.EsppPlan) error

func handlerWithDeps(getEsppPlanFn getEsppPlanFunc, putEsppPlanFn putEsppPlanFunc) func(ctx context.Context, request events.APIGatewayV2HTTPRequest) (events.APIGatewayV2HTTPResponse, error) {
	return func(ctx context.Context, request events.APIGatewayV2HTTPRequest) (events.APIGatewayV2HTTPResponse, error) {
		userID, err := auth.Subject(request)
		if err != nil {
			return utils.UnauthorizedError()
		}

		planID := request.PathParameters[constants.PathPlanID]
		if planID == "" {
			return utils.MissingPathParameterError(constants.PathPlanID)
		}

		var input models.EsppPlanInput
		if err := json.Unmarshal([]byte(request.Body), &input); err != nil || !input.IsValid() {
			return utils.InvalidRequestBodyError()
		}

		sess := session.Must(session.NewSession())
		svc := dynamodb.New(sess, aws.NewConfig().WithRegion(os.Getenv("AWS_REGION")))

		plan, err := getEsppPlanFn(svc, planID)
		if err != nil {
			slog.Error("Failed to read ESPP plan", slog.Any("error", err))
			return utils.APIResponse(500, map[string]string{"error": "Failed to update ESPP plan"})
		}

		if plan == nil {
			return utils.APIResponse(404, map[string]string{"error": "ESPP plan not found"})
		}

		if plan.UserID != userID {
			return utils.ForbiddenError()
		}

		updated := plan.Apply(input)
		if err := putEsppPlanFn(svc, updated); err != nil {
			slog.Error("Failed to update ESPP plan", slog.Any("error", err))
			return utils.APIResponse(500, map[string]string{"error": "Failed to update ESPP plan"})
		}

		return utils.APIResponse(200, updated)
	}
}

func handler(ctx context.Context, request events.APIGatewayV2HTTPRequest) (events.APIGatewayV2HTTPResponse, error) {
	handlerWithInjectedDeps := handlerWithDeps(db.GetEsppPlan, db.PutEsppPlan)
	return handlerWithInjectedDeps(ctx, request)
}

func main() {
	lambda.Start(handler)
}
