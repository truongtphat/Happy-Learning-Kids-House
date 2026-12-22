import { Icon } from '@dreamylearn/ui';

export type StarRowProps = { stars: number; max: number; label: string; animate?: boolean };

export function StarRow({ stars, max, label, animate = false }: StarRowProps) {
  return (
    <span className="flex items-center justify-center gap-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: max }, (_, index) => {
        const filled = index < stars;
        return (
          <span
            key={index}
            aria-hidden="true"
            data-filled={filled}
            className={`text-6xl md:text-7xl ${filled ? 'text-reward' : 'text-border'} ${
              animate && filled ? 'animate-star-pop motion-reduce:animate-none' : ''
            }`}
            // Stars appear one after another; 3 × 300 ms + 400 ms stays under the 2 s limit.
            style={animate && filled ? { animationDelay: `${index * 300}ms` } : undefined}
          >
            <Icon name="star" size="1em" />
          </span>
        );
      })}
    </span>
  );
}
