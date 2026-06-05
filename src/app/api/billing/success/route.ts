export async function GET(request: Request) {
  return Response.redirect(new URL("/dashboard/payments?error=Subscription activation requires NOWPayments webhook confirmation", request.url), 303);
}
