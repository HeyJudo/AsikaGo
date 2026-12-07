'use client';

import { motion, type Variants } from 'motion/react';
import {
  getVariants,
  IconWrapper,
  useAnimateIconContext,
  type IconProps,
} from '@/components/animate-ui/icons/icon';

type StoreProps = IconProps<keyof typeof animations>;

const animations = {
  default: {
    awning: {
      initial: { y: 0, scaleY: 1, transformOrigin: '50% 20%' },
      animate: {
        y: [0, -2.5, 0.6, 0],
        scaleY: [1, 0.9, 1.06, 1],
        transformOrigin: '50% 20%',
        transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
      },
    },
    door: {
      initial: { scaleX: 1, transformOrigin: '0% 100%' },
      animate: {
        scaleX: [1, 0.45, 1],
        transformOrigin: '0% 100%',
        transition: { duration: 0.48, delay: 0.06, ease: 'easeInOut' },
      },
    },
    frame: {},
  } satisfies Record<string, Variants>,
} as const;

function IconComponent({ size = 24, ...props }: StoreProps) {
  const { controls } = useAnimateIconContext();
  const variants = getVariants(animations);

  return (
    <motion.svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <motion.path
        d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"
        variants={variants.door}
        initial="initial"
        animate={controls}
      />
      <motion.path
        d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"
        variants={variants.awning}
        initial="initial"
        animate={controls}
      />
      <motion.path
        d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"
        variants={variants.frame}
        initial="initial"
        animate={controls}
      />
    </motion.svg>
  );
}

function Store(props: StoreProps) {
  return <IconWrapper icon={IconComponent} {...props} />;
}

export {
  animations,
  Store,
  Store as StoreIcon,
  type StoreProps,
  type StoreProps as StoreIconProps,
};
