/** Grey shapes where the screen will be. After a few seconds it says why it is slow. */
function Loading() {
  return (
    <div className="loading" role="status">
      <span className="hidden">Loading</span>
      <i />
      <i />
      <i />
      <p>Still loading. Your connection may be slow, so we keep trying.</p>
    </div>
  );
}

export default Loading;
