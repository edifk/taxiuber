const COLORS = [
  '#2563eb', '#7c3aed', '#db2777', '#dc2626', '#ea580c',
  '#ca8a04', '#16a34a', '#0891b2', '#4f46e5', '#9333ea',
  '#c026d3', '#e11d48', '#f97316', '#65a30d', '#059669',
  '#0d9488', '#0284c7', '#6366f1', '#a21caf', '#be123c',
];

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash);
}

function getInitials(name) {
  if (!name) return '?';
  const words = name.trim().split(/\s+/);
  if (words.length === 1) return words[0].charAt(0).toUpperCase();
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
}

export default function AvatarWithColor({ nombre, foto, size = 36, className = '' }) {
  const initials = getInitials(nombre);
  const colorIndex = hashString(nombre || '') % COLORS.length;
  const bgColor = COLORS[colorIndex];

  const style = {
    width: size,
    height: size,
    minWidth: size,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: bgColor,
    color: 'white',
    fontWeight: 700,
    fontSize: size * 0.38,
    letterSpacing: '0.5px',
    overflow: 'hidden',
    border: '2px solid rgba(255,255,255,0.3)',
    boxShadow: `0 0 0 2px ${bgColor}44`,
    userSelect: 'none',
  };

  if (foto) {
    return (
      <div style={{ position: 'relative', width: size, height: size, minWidth: size }}>
        <img
          src={foto}
          alt={nombre || ''}
          className={`user-avatar ${className}`}
          style={{ width: size, height: size, minWidth: size }}
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.nextElementSibling.style.display = 'flex';
          }}
        />
        <div
          style={{ ...style, display: 'none', position: 'absolute', top: 0, left: 0 }}
          className={`avatar-color-circle ${className}`}
          title={nombre}
        >
          {initials}
        </div>
      </div>
    );
  }

  return (
    <div style={style} className={`avatar-color-circle ${className}`} title={nombre}>
      {initials}
    </div>
  );
}
