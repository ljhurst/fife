locals {
  lasso_issuer = "https://lasso.bylukehurst.com/"
  api_domain   = "fife-api.bylukehurst.com"
  # Also the audience of the tokens the API accepts, so the frontend must request this exact string.
  api_url = "https://${local.api_domain}"

  # Keyed like the functions they invoke.
  routes = {
    espp_lot_create     = "POST /espp/lot"
    espp_lot_delete     = "DELETE /espp/lot/{lotId}"
    espp_lot_get        = "GET /espp/lot/{lotId}"
    espp_plan_create    = "POST /espp/plan"
    espp_plan_delete    = "DELETE /espp/plan/{planId}"
    espp_plan_update    = "PUT /espp/plan/{planId}"
    user_espp_lot_list  = "GET /user/espp-lot"
    user_espp_plan_list = "GET /user/espp-plan"
    user_get            = "GET /user"
    user_update         = "PUT /user"
  }
}

# HTTP API
resource "aws_apigatewayv2_api" "main" {
  name          = "fife-api"
  protocol_type = "HTTP"

  disable_execute_api_endpoint = true

  cors_configuration {
    allow_origins = ["*"]
    allow_methods = ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    allow_headers = ["Content-Type", "X-Amz-Date", "Authorization", "X-Api-Key", "X-Amz-Security-Token"]
  }
}

resource "aws_apigatewayv2_stage" "prod" {
  api_id      = aws_apigatewayv2_api.main.id
  name        = "prod"
  auto_deploy = true
}

data "aws_acm_certificate" "wildcard" {
  domain      = "*.bylukehurst.com"
  statuses    = ["ISSUED"]
  most_recent = true
}

resource "aws_apigatewayv2_domain_name" "api" {
  domain_name = local.api_domain

  domain_name_configuration {
    certificate_arn = data.aws_acm_certificate.wildcard.arn
    endpoint_type   = "REGIONAL"
    security_policy = "TLS_1_2"
  }
}

resource "aws_apigatewayv2_api_mapping" "api" {
  api_id      = aws_apigatewayv2_api.main.id
  domain_name = aws_apigatewayv2_domain_name.api.id
  stage       = aws_apigatewayv2_stage.prod.id
}

# JWT authorizer backed by Lasso
resource "aws_apigatewayv2_authorizer" "lasso" {
  api_id           = aws_apigatewayv2_api.main.id
  name             = "lasso-jwt"
  authorizer_type  = "JWT"
  identity_sources = ["$request.header.Authorization"]

  jwt_configuration {
    audience = [local.api_url]
    issuer   = local.lasso_issuer
  }
}

resource "aws_apigatewayv2_integration" "this" {
  for_each = local.routes

  api_id                 = aws_apigatewayv2_api.main.id
  integration_type       = "AWS_PROXY"
  integration_uri        = aws_lambda_function.this[each.key].invoke_arn
  payload_format_version = "2.0"
}

resource "aws_apigatewayv2_route" "this" {
  for_each = local.routes

  api_id             = aws_apigatewayv2_api.main.id
  route_key          = each.value
  target             = "integrations/${aws_apigatewayv2_integration.this[each.key].id}"
  authorization_type = "JWT"
  authorizer_id      = aws_apigatewayv2_authorizer.lasso.id
}

resource "aws_lambda_permission" "this" {
  for_each = local.routes

  statement_id  = "AllowAPIGatewayInvoke"
  action        = "lambda:InvokeFunction"
  function_name = aws_lambda_function.this[each.key].function_name
  principal     = "apigateway.amazonaws.com"
  source_arn    = "${aws_apigatewayv2_api.main.execution_arn}/*/*"
}
