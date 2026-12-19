import { daysUntil, prettyDate } from './format.js'

export default function Countdown({ exchangeDate }) {
  const days = daysUntil(exchangeDate)
  if (days === null) return null

  let big
  let sub
  if (days > 1) {
    big = days + ' days to the exchange'
    sub = 'Gifts open ' + prettyDate(exchangeDate)
  } else if (days === 1) {
    big = 'Tomorrow is the day'
    sub = 'Hope you have bought something'
  } else if (days === 0) {
    big = 'It is today'
    sub = 'Go on then, hand it over'
  } else {
    big = 'The exchange has been and gone'
    sub = 'It was ' + prettyDate(exchangeDate)
  }

  return (
    <div className="countdown">
      <span className="countdown-emoji" aria-hidden="true">🎄</span>
      <span>
        <span className="countdown-big" style={{ display: 'block' }}>{big}</span>
        <span className="countdown-sub">{sub}</span>
      </span>
    </div>
  )
}
