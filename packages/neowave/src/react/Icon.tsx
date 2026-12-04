import { forwardRef } from 'react';
import type { LucideProps } from 'lucide-react';
import { ICONS, type IconName } from './icon-registry';

export type { IconName } from './icon-registry';
export interface IconProps extends Omit<LucideProps, 'ref'> {
  /** Lucide name from the project's shared icon vocabulary. */
  name: IconName;
}

/** Official NEOWAVE icon: Lucide SVG, currentColor and the theme's stroke (`--nw-icon-stroke`, 2 by default).
 * Passing `strokeWidth` (or `absoluteStrokeWidth`) fixes this icon's stroke regardless of the theme.
 * Decorative icons are hidden from assistive technology. Supply aria-label for standalone meaning.
 * @example <Icon name="house" size={20} />
 */
export const Icon = forwardRef<SVGSVGElement, IconProps>(
  ({ name, size = 20, color = 'currentColor', strokeWidth, className = '', ...props }, ref) => {
    const Component = ICONS[name];
    if (!Component) return null;
    const labelled = !!(props['aria-label'] || props['aria-labelledby']);
    // Without its own stroke the icon follows --nw-icon-stroke (base.css); with one, the attribute wins.
    const ownStroke = strokeWidth !== undefined || !!props.absoluteStrokeWidth;
    return (
      <Component
        ref={ref}
        size={size}
        color={color}
        strokeWidth={strokeWidth ?? 2}
        data-stroke={ownStroke ? '' : undefined}
        aria-hidden={labelled ? undefined : true}
        role={labelled ? 'img' : undefined}
        className={`nw-icon ${className}`.trim()}
        {...props}
      />
    );
  },
);
Icon.displayName = 'Icon';
export default Icon;
