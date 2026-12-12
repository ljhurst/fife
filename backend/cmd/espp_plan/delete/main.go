package main

import (
	"context"
	"log/slog"
	"os"
	"slices"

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
type getEsppLotsByUserIDFunc func(svc dynamodbiface.DynamoDBAPI, userID string) ([]*models.EsppLot, error)
type deleteEsppPlanFunc func(svc dynamodbiface.DynamoDBAPI, id string) error

func handlerWithDeps(getEsppPlanFn getEsppPlanFunc, getEsppLotsByUserIDFn getEsppLotsByUserIDFunc, deleteEsppPlanFn deleteEsppPlanFunc) func(ctx context.Context, request events.APIGatewayV2HTTPRequest) (events.APIGatewayV2HTTPResponse, error) {
	return func(ctx context.Context, request events.APIGatewayV2HTTPRequest) (events.APIGatewayV2HTTPResponse, error) {
		userID, err := auth.Subject(request)
		if err != nil {
			return utils.UnauthorizedError()
		}

		planID := request.PathParameters[constants.PathPlanID]
		if planID == "" {
			return utils.MissingPathParameterError(constants.PathPlanID)
		}

		sess := session.Must(session.NewSession())
		svc := dynamodb.New(sess, aws.NewConfig().WithRegion(os.Getenv("AWS_REGION")))

		plan, err := getEsppPlanFn(svc, planID)
		if err != nil {
			return deleteFailed(err)
		}

		if plan == nil {
			return utils.APIResponse(404, map[string]string{"error": "ESPP plan not found"})
		}

		if plan.UserID != userID {
			return utils.ForbiddenError()
		}

		lots, err := getEsppLotsByUserIDFn(svc, userID)
		if err != nil {
			return deleteFailed(err)
		}

		if slices.ContainsFunc(lots, func(lot *models.EsppLot) bool { return lot.PlanID == planID }) {
			return utils.APIResponse(409, map[string]string{"error": "ESPP plan has lots"})
		}

		if err := deleteEsppPlanFn(svc, planID); err != nil {
			return deleteFailed(err)
		}

		return utils.APIResponse(200, map[string]string{"message": "ESPP plan deleted successfully"})
	}
}

func deleteFailed(err error) (events.APIGatewayV2HTTPResponse, error) {
	slog.Error("Failed to delete ESPP plan", slog.Any("error", err))
	return utils.APIResponse(500, map[string]string{"error": "Failed to delete ESPP plan"})
}

func handler(ctx context.Context, request events.APIGatewayV2HTTPRequest) (events.APIGatewayV2HTTPResponse, error) {
	handlerWithInjectedDeps := handlerWithDeps(db.GetEsppPlan, db.GetEsppLotsByUserID, db.DeleteEsppPlan)
	return handlerWithInjectedDeps(ctx, request)
}

func main() {
	lambda.Start(handler)
}
