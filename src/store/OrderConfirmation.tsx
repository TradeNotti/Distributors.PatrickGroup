export default function OrderConfirmation({ orderId, navigate }: { orderId: string; navigate: (path: string) => void }) {
  return (
    <div className="store-page">
      <div className="cart-page">
        <div className="confirmation">
          <img src="/brand/logo-green.png" alt="Nzei" className="confirmation-logo" />
          <h1 className="page-title">Agizo #{orderId} limepokelewa</h1>
          <p className="notice">
            Asante! Utapokea ombi la malipo kwenye simu yako ili kukamilisha agizo lako. Baada ya malipo
            kuthibitishwa, bidhaa zako zitafikishwa bure siku inayofuata, ndani ya Dar es Salaam.
          </p>
          <button className="btn btn-primary" onClick={() => navigate('/')}>
            Rudi dukani
          </button>
        </div>
      </div>
    </div>
  );
}
