import Link from 'next/link';
import type { FocusEvent } from 'react';

import { NCR_STATUS, type recordsAt } from '../lib/timeline';
import type { ComparisonView } from '../scene/types';
import styles from './journey.module.css';

const VIEWS: readonly { id: ComparisonView; label: string }[] = [
  { id: 'bim', label: 'Approved BIM' },
  { id: 'actual', label: 'Site capture' },
  { id: 'combined', label: 'Combined' },
];

const WORK_PACKAGES = [
  { name: 'Substructure and ground frame', actual: 100, planned: 100 },
  { name: 'Level 1 slab and columns', actual: 100, planned: 100 },
  { name: 'Level 2 columns', actual: 62, planned: 80 },
  { name: 'Level 3 slab', actual: 45, planned: 50 },
  { name: 'Blockwork infill', actual: 38, planned: 45 },
  { name: 'Levels 3 to 5 frame', actual: 0, planned: 10 },
];

const CHECKS = [
  'Dimensions within tolerance',
  'Cover to reinforcement',
  'Verticality',
  'Surface finish',
];

const STEPS = [
  'Raised',
  'Assigned',
  'Corrective action',
  'Verification',
  'Closed',
];

const stepState = (index: number, step: number) => {
  if (index < step || step === STEPS.length - 1) return 'done';
  return index === step ? 'active' : undefined;
};

interface JourneyStoryProps {
  view: ComparisonView;
  onViewChange: (view: ComparisonView) => void;
  records: ReturnType<typeof recordsAt>;
  photo: string | null;
  onFocusPane: (event: FocusEvent<HTMLElement>) => void;
  onReplay: () => void;
}

/**
 * The copy of the journey. Each pane carries the stretch of the timeline it
 * belongs to in `data-from` and `data-to`; `data-seq` marks the first pane of a
 * sequence.
 */
export function JourneyStory({
  view,
  onViewChange,
  records,
  photo,
  onFocusPane,
  onReplay,
}: JourneyStoryProps) {
  const { checks, flagged, step } = records;
  const pane = (from: number, to: number) => ({
    'data-from': from,
    'data-to': to,
    onFocus: onFocusPane,
  });

  return (
    <div className={styles.overlay}>
      <section className={styles.caption} data-seq="0" {...pane(-1, 0.036)}>
        <div className={styles.kicker}>ECHNO. Construction, connected.</div>
        <h1>
          Complete visibility. Connected control. Better construction
          management.
        </h1>
        <p>
          One platform to manage construction projects, people, assets,
          procurement, inspections, finance and site intelligence.
        </p>
        <p className={styles.hint}>
          <span aria-hidden="true" />
          Scroll to follow the rover
        </p>
      </section>
      <section className={styles.caption} {...pane(0.036, 0.07)}>
        <h2>Construction is complex.</h2>
        <p>
          Projects involve people, processes, resources and decisions, all
          moving at once.
        </p>
      </section>
      <section className={styles.caption} {...pane(0.07, 0.113)}>
        <div className={styles.kicker}>Sequence 1 · Site entry</div>
        <h2>Every project has a story.</h2>
        <p>
          Echno connects site activity with project management, linking physical
          construction activities with digital project intelligence.
        </p>
      </section>
      <section className={styles.caption} {...pane(0.113, 0.152)}>
        <h2>Into the building.</h2>
        <p>Explore how site intelligence connects with the wider platform.</p>
      </section>

      <section className={styles.panel} data-seq="1" {...pane(0.198, 0.318)}>
        <div className={styles.kicker}>Sequence 2 · Spatial scanning</div>
        <h2>Measure what matters.</h2>
        <p>
          Capture the physical dimensions and spatial characteristics of the
          construction environment.
        </p>
        <div className={styles.stats}>
          <div>
            <strong data-readout="points">0</strong>points captured
          </div>
          <div>
            <strong data-readout="coverage">0%</strong>room coverage
          </div>
        </div>
      </section>

      <section className={styles.panel} data-seq="2" {...pane(0.328, 0.478)}>
        <div className={styles.kicker}>Sequence 3 · BIM comparison</div>
        <h2>Compare what was designed with what was actually built.</h2>
        <p>
          Connect captured site conditions with approved BIM models to identify
          deviations.
        </p>
        <div
          className={styles.segmented}
          role="group"
          aria-label="Comparison view"
        >
          {VIEWS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => onViewChange(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={styles.deviation} data-readout="deviation">
          <strong>Column C3 is 90 mm east of design</strong>
          Tolerance ±25 mm. Captured spacing C2 to C3 reads 9.09 m against 9.00
          m approved.
        </div>
      </section>

      <section className={styles.panel} data-seq="3" {...pane(0.535, 0.638)}>
        <div className={styles.kicker}>Sequence 4 · Progress monitoring</div>
        <h2>Progress measured against the plan.</h2>
        <p>
          Visualise actual construction progress against planned milestones and
          identify deviations.
        </p>
        <div className={styles.legend}>
          <span>
            <i style={{ background: 'var(--cyan)' }} />
            Complete
          </span>
          <span>
            <i style={{ background: 'var(--amber)' }} />
            In progress
          </span>
          <span>
            <i style={{ boxShadow: 'inset 0 0 0 1.5px #dfe7ec' }} />
            Pending
          </span>
        </div>
      </section>
      <section className={styles.card} data-card {...pane(0.56, 0.638)}>
        <h3>Block A · Structure</h3>
        <div className={styles.sub}>
          Week 32 progress against baseline programme
        </div>
        <div className={styles.kpi}>
          <div>
            <strong>54%</strong>
            <span>actual</span>
          </div>
          <div>
            <strong>61%</strong>
            <span>planned</span>
          </div>
          <div>
            <strong style={{ color: 'var(--orange)' }}>7 days</strong>
            <span>behind on level 2</span>
          </div>
        </div>
        <div className={styles.workPackages}>
          {WORK_PACKAGES.map(({ name, actual, planned }) => (
            <div key={name}>
              <span>{name}</span>
              <em>{`${actual}% of ${planned}%`}</em>
              <span className={styles.meter} aria-hidden="true">
                <u
                  style={{
                    width: `${actual}%`,
                    background: actual === 100 ? 'var(--cyan)' : 'var(--amber)',
                  }}
                />
                <s style={{ left: `${planned}%` }} />
              </span>
            </div>
          ))}
        </div>
        <div className={styles.sample}>
          Sample data for this demo. White tick marks the planned position.
        </div>
      </section>

      <section className={styles.panel} data-seq="4" {...pane(0.662, 0.78)}>
        <div className={styles.kicker}>Sequence 5 · Quality inspection</div>
        <h2>Quality begins with visibility.</h2>
        <p>
          Capture inspection evidence, standardise quality assessments and
          maintain traceability.
        </p>
      </section>
      <section className={styles.card} data-card {...pane(0.7, 0.78)}>
        <h3>QI-2311 · Column pour check</h3>
        <div className={styles.sub}>Block A · Ground floor · Grid C12</div>
        <div className={styles.photo} data-flag={flagged}>
          {photo && (
            // A frame rendered in the browser, so there is nothing to optimise.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Rover photograph of concrete column C12" />
          )}
          <i aria-hidden="true" />
          <b>Captured by rover · 14:32</b>
        </div>
        <ul className={styles.checks}>
          {CHECKS.map((label, i) => (
            <li
              key={label}
              data-done={i < checks}
              data-fail={i === CHECKS.length - 1}
            >
              {label}
              <span className="sr-only">
                {i === CHECKS.length - 1 ? ' (failed)' : ' (passed)'}
              </span>
            </li>
          ))}
        </ul>
        <dl>
          <dt>Observation</dt>
          <dd>Honeycombing, about 150 × 100 mm, front face at 1.4 m</dd>
          <dt>Assigned to</dt>
          <dd>Site engineer, concrete works</dd>
          <dt>Status</dt>
          <dd>
            <span
              className={styles.pill}
              data-tone={flagged ? 'orange' : undefined}
            >
              {flagged ? 'Flagged for review' : 'In progress'}
            </span>
          </dd>
        </dl>
        <div className={styles.sample}>Sample record for this demo.</div>
      </section>

      <section className={styles.panel} data-seq="5" {...pane(0.8, 0.89)}>
        <div className={styles.kicker}>Sequence 6 · Issues and NCR</div>
        <h2>From observation to resolution.</h2>
        <p>
          Connect quality observations with corrective actions, assigned
          responsibilities and documented closure.
        </p>
      </section>
      <section className={styles.card} data-card {...pane(0.81, 0.89)}>
        <h3>NCR-0147 · Honeycombing at C12</h3>
        <div className={styles.sub}>
          Raised from QI-2311 · evidence linked to column C12
        </div>
        <ol className={styles.steps}>
          {STEPS.map((label, i) => (
            <li key={label} data-state={stepState(i, step)}>
              {label}
            </li>
          ))}
        </ol>
        <dl>
          <dt>Responsible</dt>
          <dd>Concrete subcontractor</dd>
          <dt>Action</dt>
          <dd>
            Break out loose material, apply approved repair mortar to method
            statement
          </dd>
          <dt>Verification</dt>
          <dd>QA engineer re-inspection with photo evidence</dd>
          <dt>Status</dt>
          <dd>
            <span
              className={styles.pill}
              data-tone={step === STEPS.length - 1 ? 'cyan' : 'orange'}
            >
              {NCR_STATUS[step]}
            </span>
          </dd>
        </dl>
        <div className={styles.sample}>Sample record for this demo.</div>
      </section>

      <section className={styles.panel} data-seq="6" {...pane(0.895, 0.958)}>
        <div className={styles.kicker}>Sequence 7 · Platform</div>
        <h2>Site data becomes connected layers.</h2>
        <p>
          BIM geometry, progress, inspection records and NCRs sit on one model
          of the building.
        </p>
      </section>
      <section className={styles.finale} data-finale {...pane(0.962, 2)}>
        <div className={styles.mark}>
          <i aria-hidden="true" />
          ECHNO
        </div>
        <h2>One site. One connected intelligence layer.</h2>
        <p>
          Projects, people, assets, inspections, procurement and finance,
          connected to what is happening on site.
        </p>
        <div className={styles.actions}>
          <Link href="/features" className={styles.primary}>
            Explore the Echno platform
          </Link>
          <button type="button" className={styles.secondary} onClick={onReplay}>
            Replay the journey
          </button>
        </div>
      </section>
    </div>
  );
}
