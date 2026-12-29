import { refresh } from "../hooks/useData";

/** Shows a screen's data, or says that it is loading or why it could not. */
function Loaded({ state, children }) {
  if (state.data) {
    return (
      <>
        {state.error && <Failed message={`These numbers may be old. ${state.error}`} />}
        {children(state.data)}
      </>
    );
  }
  return state.error ? <Failed message={state.error} /> : <p className="loading">Loading</p>;
}

function Failed({ message }) {
  return (
    <div className="empty" role="alert">
      <p>{message}</p>
      <button className="main-button" onClick={refresh}>
        Try again
      </button>
    </div>
  );
}

export default Loaded;
