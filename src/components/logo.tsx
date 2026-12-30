/** The FrameSpot mark and wordmark: an aperture of seven blades, in the colour of the text. */
export function Logo() {
  return (
    <>
      <svg aria-hidden="true" viewBox="-50 -50 100 100" className="site-mark" fill="currentColor">
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} transform={`rotate(${(i * 360) / 7})`} d="M-11.5 -17.4L31.9 -37.2A49 49 0 0 0 -3.7 -48.9Z" />
        ))}
      </svg>
      <span>Frame<b>Spot</b></span>
    </>
  );
}
