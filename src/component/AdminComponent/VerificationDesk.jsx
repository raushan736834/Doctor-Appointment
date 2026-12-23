import { useState } from "react";
import { useLocation } from "react-router-dom";
import DoctorVerification from "./DoctorVerification";
import CredentialReviews from "./CredentialReviews";
export default function VerificationDesk() {
  const route = useLocation();
  const [changes, show] = useState(!!route.state?.credentials);
  return (
    <>
      <div className="hd-pagehead mb-5">
        <h1>Doctor verification</h1>
      </div>
      <div className="hd-switch">
        <button aria-pressed={!changes} onClick={() => show(false)}>
          Applications
        </button>
        <button aria-pressed={changes} onClick={() => show(true)}>
          Credential changes
        </button>
      </div>
      {changes ? <CredentialReviews /> : <DoctorVerification />}
    </>
  );
}
