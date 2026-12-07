export default function OrderConfirmation({ orderId, navigate }: { orderId: string; navigate: (path: string) => void }) {
  return (
    <div className="store-page">
      <div className="cart-page">
        <div className="confirmation">
          <img src="/brand/logo-green.png" alt="Nzei" className="confirmation-logo" />
          <h1 className="page-title">Order #{orderId} received</h1>
          <p className="notice">
            Thank you! We'll call or SMS you shortly to confirm your order. Delivery is free and next-day within Dar
            es Salaam — pay by mobile money (M-Pesa, Tigo Pesa, Airtel Money) when it arrives.
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Back to shop
          </button>
        </div>
      </div>
    </div>
  );
}
