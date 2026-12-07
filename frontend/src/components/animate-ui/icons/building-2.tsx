'use client';

import { motion, type Variants } from 'motion/react';
import {
  getVariants,
  IconWrapper,
  useAnimateIconContext,
  type IconProps,
} from '@/components/animate-ui/icons/icon';

type Building2Props = IconProps<keyof typeof animations>;

const animations = {
  default: {
    tower: {
      initial: { y: 0 },
      animate: {
        y: [0, -1.8, 0.4, 0],
        transition: { duration: 0.46, ease: [0.22, 1, 0.36, 1] },
      },
    },
    wings: {
      initial: { scaleX: 1, transformOrigin: '50% 100%' },
      animate: {
        scaleX: [1, 1.06, 1],
        transformOrigin: '50% 100%',
        transition: { duration: 0.46, ease: 'easeInOut' },
      },
    },
    window1: {
      initial: { pathLength: 1, opacity: 1 },
      animate: {
        pathLength: [0, 1],
        opacity: [0, 1],
        transition: { duration: 0.24, delay: 0.08, ease: 'easeOut' },
      },
    },
    window2: {
      initial: { pathLength: 1, opacity: 1 },
      animate: {
        pathLength: [0, 1],
        opacity: [0, 1],
        transition: { duration: 0.24, delay: 0.18, ease: 'easeOut' },
      },
    },
  } satisfies Record<string, Variants>,
} as const;

function IconComponent({ size = 24, ...props }: Building2Props) {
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
        d="M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2"
        variants={variants.wings}
        initial="initial"
        animate={controls}
      />
      <motion.g variants={variants.tower} initial="initial" animate={controls}>
        <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16" />
        <path d="M14 21v-3a2 2 0 0 0-4 0v3" />
        <motion.path
          d="M10 8h4"
          variants={variants.window1}
          initial="initial"
          animate={controls}
        />
        <motion.path
          d="M10 12h4"
          variants={variants.window2}
          initial="initial"
          animate={controls}
        />
      </motion.g>
    </motion.svg>
  );
}

function Building2(props: Building2Props) {
  return <IconWrapper icon={IconComponent} {...props} />;
}

export {
  animations,
  Building2,
  Building2 as Building2Icon,
  type Building2Props,
  type Building2Props as Building2IconProps,
};
