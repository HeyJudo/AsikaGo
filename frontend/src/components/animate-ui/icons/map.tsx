'use client';

import { motion, type Variants } from 'motion/react';
import {
  getVariants,
  IconWrapper,
  useAnimateIconContext,
  type IconProps,
} from '@/components/animate-ui/icons/icon';

type MapProps = IconProps<keyof typeof animations>;

const animations = {
  default: {
    group: {
      initial: { scaleX: 1, skewY: 0, transformOrigin: '50% 50%' },
      animate: {
        scaleX: [1, 0.72, 1.05, 1],
        skewY: [0, -5, 2, 0],
        transformOrigin: '50% 50%',
        transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
      },
    },
    fold1: {
      initial: { scaleY: 1, transformOrigin: '50% 50%' },
      animate: {
        scaleY: [1, 0.82, 1],
        transformOrigin: '50% 50%',
        transition: { duration: 0.42, ease: 'easeInOut' },
      },
    },
    fold2: {
      initial: { scaleY: 1, transformOrigin: '50% 50%' },
      animate: {
        scaleY: [1, 0.82, 1],
        transformOrigin: '50% 50%',
        transition: { duration: 0.42, delay: 0.08, ease: 'easeInOut' },
      },
    },
  } satisfies Record<string, Variants>,
} as const;

function IconComponent({ size = 24, ...props }: MapProps) {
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
      <motion.g variants={variants.group} initial="initial" animate={controls}>
        <path d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z" />
        <motion.path
          d="M9 3.236v15"
          variants={variants.fold1}
          initial="initial"
          animate={controls}
        />
        <motion.path
          d="M15 5.764v15"
          variants={variants.fold2}
          initial="initial"
          animate={controls}
        />
      </motion.g>
    </motion.svg>
  );
}

function Map(props: MapProps) {
  return <IconWrapper icon={IconComponent} {...props} />;
}

export {
  animations,
  Map,
  Map as MapIcon,
  type MapProps,
  type MapProps as MapIconProps,
};
