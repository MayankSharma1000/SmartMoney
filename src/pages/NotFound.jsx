import { Link } from "react-router-dom";

import AuthPage from "../components/AuthPage";

function NotFound() {
  return (
    <AuthPage title="This page does not exist" intro="The address may be mistyped, or the page has moved.">
      <Link to="/" className="main-button">
        Go to the first screen
      </Link>
    </AuthPage>
  );
}

export default NotFound;
