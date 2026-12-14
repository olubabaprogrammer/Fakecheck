import Image from "next/image";

import {
  ANATOMY_COPY,
  ANATOMY_PARTS,
  EXPLODED_SIZE,
} from "./anatomyConfig";

export function Anatomy() {
  return (
    <section
      aria-labelledby="anatomy-heading"
      className="anatomy"
      data-anatomy
    >
      <div className="anatomy__intro" data-anatomy-intro>
        <p className="anatomy__kicker">{ANATOMY_COPY.kicker}</p>
        <h2 id="anatomy-heading" className="anatomy__heading">
          {ANATOMY_COPY.heading}
        </h2>
      </div>

      <h2 className="anatomy__title" data-anatomy-title>
        {ANATOMY_COPY.title.map((line) => (
          <span className="anatomy__title-line" key={line}>
            <span className="anatomy__title-inner" data-anatomy-title-line>
              {line}
            </span>
          </span>
        ))}
      </h2>

      <svg
        aria-hidden="true"
        className="anatomy__leaders"
        data-anatomy-leaders
        focusable="false"
      >
        {ANATOMY_PARTS.map((part) => (
          <g data-leader={part.id} key={part.id}>
            <path
              className="anatomy__leader-path"
              data-leader-path={part.id}
              d=""
              pathLength="1"
            />
            <circle
              className="anatomy__leader-ring"
              data-leader-ring={part.id}
              r="3"
            />
            <circle
              className="anatomy__leader-dot"
              data-leader-dot={part.id}
              r="1.25"
            />
          </g>
        ))}
      </svg>

      <div
        aria-hidden="true"
        className="anatomy__markers"
        data-anatomy-markers
      >
        {ANATOMY_PARTS.map((part) => (
          <span
            className="anatomy__marker"
            data-anatomy-marker={part.id}
            key={part.id}
          >
            {Number(part.number)}
          </span>
        ))}
      </div>

      <figure className="anatomy__static-media">
        <div className="anatomy__static-frame">
          <Image
            alt="Exploded view of a medicine pack: outer carton, printed sleeve, QR code label, scratch panel and blister pack"
            height={EXPLODED_SIZE.height}
            loading="eager"
            sizes="(max-width: 1152px) calc(100vw - 2rem), 1152px"
            src="/media/exploded.jpeg"
            width={EXPLODED_SIZE.width}
          />
          <div aria-hidden="true" className="anatomy__static-markers">
            {ANATOMY_PARTS.map((part) => (
              <span
                className="anatomy__static-marker"
                key={part.id}
                style={{
                  left: `${part.anchor.x * 100}%`,
                  top: `${part.anchor.y * 100}%`,
                }}
              >
                {Number(part.number)}
              </span>
            ))}
          </div>
        </div>
      </figure>

      <dl className="anatomy__list" data-anatomy-list>
        {ANATOMY_PARTS.map((part) => (
          <div className="anatomy__item" data-anatomy-item={part.id} key={part.id}>
            <dt className="anatomy__term">
              <span className="anatomy__term-inner" data-drift-label>
                <span className="anatomy__badge">{part.number}</span>
                <span className="anatomy__name">{part.name}</span>
              </span>
            </dt>
            <dd className="anatomy__description">
              <span className="anatomy__description-inner" data-drift-label>
                {part.description}
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
