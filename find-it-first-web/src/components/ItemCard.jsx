function ItemCard({ item, onSelect }) {
  const isFoundCard = item.type === 'FOUND' && item.category === 'CARDS'
  const photoUrl = isFoundCard ? null : item.photoUrl
  const status =
    item.status === 'OPEN'
      ? item.type === 'LOST'
        ? 'LOST'
        : 'FOUND'
      : item.status === 'RESERVED'
        ? 'RESERVED'
        : item.status
  const statusStyle =
    status === 'FOUND' || status === 'LOST'
      ? 'status-tag--filled'
      : status === 'RETURNED'
        ? 'status-tag--returned'
        : 'status-tag--outlined'

  return (
    <button
      className="item-card"
      type="button"
      onClick={() => onSelect(item)}
      aria-label={`${item.title}, ${item.type.toLowerCase()}, ${item.location}`}
    >
      <span
        className={`item-card__image${isFoundCard && !photoUrl ? ' item-card__image--masked' : ''}`}
        aria-hidden="true"
      >
        {isFoundCard ? (
          'CARD'
        ) : photoUrl ? (
          <img alt="" className="item-card__photo" src={photoUrl} />
        ) : null}
      </span>
      <span className="item-card__content">
        <span className="item-card__title">{item.title}</span>
        <span className={`status-tag ${statusStyle}`} aria-label={`Status: ${status}`}>
          {status}
        </span>
        <span className="item-card__meta">
          {item.location || 'Location unavailable'}
          {item.time ? <> <span aria-hidden="true">·</span> {item.time}</> : null}
        </span>
      </span>
    </button>
  )
}

export default ItemCard
