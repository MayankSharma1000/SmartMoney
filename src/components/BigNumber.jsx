/** The main number of a screen. Longer amounts get smaller, so they never break in two. */
const BigNumber = ({ children }) => (
  <strong className="big-number" style={{ "--letters": Math.max(6, children.length) }}>
    {children}
  </strong>
);

export default BigNumber;
