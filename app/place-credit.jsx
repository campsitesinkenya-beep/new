export function PlaceCredit({ photo }) {
  return (
    <p className="place-credit">
      Photo:{" "}
      <a href={photo.source} rel="noopener noreferrer" target="_blank">
        {photo.by}
      </a>
      ,{" "}
      <a href={photo.licenceUrl} rel="noopener noreferrer" target="_blank">
        {photo.licence}
      </a>
    </p>
  );
}
