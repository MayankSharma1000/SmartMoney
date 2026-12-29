function AuthField({ label, hint, icon, ...input }) {
  return (
    <label className="input-group">
      <span>{label}</span>
      <div className="input-box">
        {icon}
        <input required {...input} />
      </div>
      {hint && <small className="input-hint">{hint}</small>}
    </label>
  );
}

export default AuthField;
