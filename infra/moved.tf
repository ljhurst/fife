# Keeps the live resources in place under their new addresses. Safe to delete once applied.

moved {
  from = aws_apigatewayv2_integration.espp_lot_create
  to   = aws_apigatewayv2_integration.this["espp_lot_create"]
}

moved {
  from = aws_apigatewayv2_integration.espp_lot_delete
  to   = aws_apigatewayv2_integration.this["espp_lot_delete"]
}

moved {
  from = aws_apigatewayv2_integration.espp_lot_get
  to   = aws_apigatewayv2_integration.this["espp_lot_get"]
}

moved {
  from = aws_apigatewayv2_integration.user_espp_lot_list
  to   = aws_apigatewayv2_integration.this["user_espp_lot_list"]
}

moved {
  from = aws_apigatewayv2_integration.user_get
  to   = aws_apigatewayv2_integration.this["user_get"]
}

moved {
  from = aws_apigatewayv2_integration.user_update
  to   = aws_apigatewayv2_integration.this["user_update"]
}

moved {
  from = aws_apigatewayv2_route.espp_lot_post
  to   = aws_apigatewayv2_route.this["espp_lot_create"]
}

moved {
  from = aws_apigatewayv2_route.espp_lot_id_delete
  to   = aws_apigatewayv2_route.this["espp_lot_delete"]
}

moved {
  from = aws_apigatewayv2_route.espp_lot_id_get
  to   = aws_apigatewayv2_route.this["espp_lot_get"]
}

moved {
  from = aws_apigatewayv2_route.user_espp_lot_get
  to   = aws_apigatewayv2_route.this["user_espp_lot_list"]
}

moved {
  from = aws_apigatewayv2_route.user_get
  to   = aws_apigatewayv2_route.this["user_get"]
}

moved {
  from = aws_apigatewayv2_route.user_put
  to   = aws_apigatewayv2_route.this["user_update"]
}

moved {
  from = aws_lambda_permission.espp_lot_create
  to   = aws_lambda_permission.this["espp_lot_create"]
}

moved {
  from = aws_lambda_permission.espp_lot_delete
  to   = aws_lambda_permission.this["espp_lot_delete"]
}

moved {
  from = aws_lambda_permission.espp_lot_get
  to   = aws_lambda_permission.this["espp_lot_get"]
}

moved {
  from = aws_lambda_permission.user_espp_lot_list
  to   = aws_lambda_permission.this["user_espp_lot_list"]
}

moved {
  from = aws_lambda_permission.user_get
  to   = aws_lambda_permission.this["user_get"]
}

moved {
  from = aws_lambda_permission.user_update
  to   = aws_lambda_permission.this["user_update"]
}
