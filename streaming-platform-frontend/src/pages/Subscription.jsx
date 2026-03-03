import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import styles from './Subscription.module.css'

function formatINR(amount) {
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount)
  } catch {
    return `₹${amount}`
  }
}

export default function Subscription() {
  const { isLoggedIn, user } = useAuth()
  const navigate = useNavigate()

  const [plans, setPlans] = useState([])
  const [mySub, setMySub] = useState(null)
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')

  const currentPlanId = mySub?.subscription?.planId ?? null

  const sortedPlans = useMemo(() => {
    return [...plans].sort((a, b) => (a.price ?? 0) - (b.price ?? 0))
  }, [plans])

  useEffect(() => {
    if (!isLoggedIn) navigate('/login')
  }, [isLoggedIn, navigate])

  useEffect(() => {
    let mounted = true
    async function run() {
      try {
        setLoading(true)
        setError('')
        const [p, s, pay] = await Promise.all([
          api.getSubscriptionPlans(),
          api.getMySubscription(),
          api.getSubscriptionPayments(),
        ])
        if (!mounted) return
        setPlans(p)
        setMySub(s)
        setPayments(pay.payments || [])
      } catch (e) {
        if (!mounted) return
        setError(e?.message || 'Failed to load subscription data')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    run()
    return () => {
      mounted = false
    }
  }, [])

  const refresh = async () => {
    const [s, pay] = await Promise.all([api.getMySubscription(), api.getSubscriptionPayments()])
    setMySub(s)
    setPayments(pay.payments || [])
  }

  const upgrade = async (planId) => {
    try {
      setActionLoading(true)
      setError('')
      await api.upgradeSubscription(planId)
      await refresh()
    } catch (e) {
      setError(e?.message || 'Upgrade failed')
    } finally {
      setActionLoading(false)
    }
  }

  const cancel = async () => {
    try {
      setActionLoading(true)
      setError('')
      await api.cancelSubscription()
      await refresh()
    } catch (e) {
      setError(e?.message || 'Cancel failed')
    } finally {
      setActionLoading(false)
    }
  }

  if (!isLoggedIn) return null

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Subscription</h1>
          <p className={styles.subTitle}>Manage your plan and billing.</p>
        </div>
        <div className={styles.user}>
          <div className={styles.userName}>{user?.name}</div>
          <div className={styles.userEmail}>{user?.email}</div>
        </div>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      <section className={styles.section}>
        <h2 className={styles.h2}>Current plan</h2>
        {loading ? (
          <div className={styles.card}>Loading…</div>
        ) : (
          <div className={styles.card}>
            <div className={styles.currentTop}>
              <div>
                <div className={styles.badge}>{mySub?.subscription?.planName || 'Free'}</div>
                <div className={styles.meta}>
                  {mySub?.subscription?.expiry ? (
                    <span>Expires: {mySub.subscription.expiry}</span>
                  ) : (
                    <span>No expiry</span>
                  )}
                  {mySub?.subscription?.isExpired ? <span className={styles.expired}>Expired</span> : null}
                </div>
              </div>
              <button
                className={styles.dangerBtn}
                onClick={cancel}
                disabled={actionLoading || currentPlanId === 1}
                title={currentPlanId === 1 ? 'Already on Free plan' : 'Cancel subscription'}
              >
                {actionLoading ? 'Working…' : 'Cancel'}
              </button>
            </div>
            <div className={styles.kv}>
              <div>
                <div className={styles.k}>Devices</div>
                <div className={styles.v}>{mySub?.subscription?.plan?.maxDevices ?? '-'}</div>
              </div>
              <div>
                <div className={styles.k}>Quality</div>
                <div className={styles.v}>{mySub?.subscription?.plan?.maxQuality ?? '-'}</div>
              </div>
              <div>
                <div className={styles.k}>Downloads</div>
                <div className={styles.v}>{mySub?.subscription?.plan?.downloadsAllowed ?? '-'}</div>
              </div>
            </div>
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.h2}>Plans</h2>
        {loading ? (
          <div className={styles.grid}>
            <div className={styles.planCard}>Loading…</div>
            <div className={styles.planCard}>Loading…</div>
            <div className={styles.planCard}>Loading…</div>
          </div>
        ) : (
          <div className={styles.grid}>
            {sortedPlans.map((p) => {
              const isCurrent = currentPlanId === p.id
              const priceText = p.price === 0 ? 'Free' : formatINR(p.price)
              return (
                <div key={p.id} className={`${styles.planCard} ${isCurrent ? styles.activePlan : ''}`}>
                  <div className={styles.planTop}>
                    <div className={styles.planName}>{p.name}</div>
                    <div className={styles.planPrice}>
                      {priceText}
                      {p.price > 0 ? <span className={styles.planDuration}> / {p.duration}</span> : null}
                    </div>
                  </div>
                  <ul className={styles.list}>
                    {(p.features || []).slice(0, 6).map((f, idx) => (
                      <li key={idx}>{f}</li>
                    ))}
                  </ul>
                  <div className={styles.smallMeta}>
                    <span>{p.limitations?.devices ?? p.max_devices} devices</span>
                    <span>{p.limitations?.quality ?? p.max_quality}</span>
                    <span>{p.limitations?.downloads ?? p.downloads_allowed} downloads</span>
                  </div>
                  <button
                    className={styles.primaryBtn}
                    onClick={() => upgrade(p.id)}
                    disabled={actionLoading || isCurrent}
                    title={isCurrent ? 'Current plan' : 'Upgrade to this plan'}
                  >
                    {isCurrent ? 'Current' : actionLoading ? 'Working…' : 'Choose plan'}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.h2}>Payments</h2>
        {loading ? (
          <div className={styles.card}>Loading…</div>
        ) : payments.length === 0 ? (
          <div className={styles.card}>No payments yet.</div>
        ) : (
          <div className={styles.card}>
            <div className={styles.table}>
              <div className={styles.tHead}>
                <div>Date</div>
                <div>Plan</div>
                <div>Amount</div>
                <div>Status</div>
              </div>
              {payments.map((pay) => (
                <div key={pay.id} className={styles.tRow}>
                  <div>{String(pay.created_at || '').slice(0, 10)}</div>
                  <div>{pay.plan_name}</div>
                  <div>{formatINR(pay.amount || 0)}</div>
                  <div className={styles.status}>{pay.status}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

