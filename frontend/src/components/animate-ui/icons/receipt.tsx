'use client';

import { motion, type Variants } from 'motion/react';
import {
  getVariants,
  IconWrapper,
  useAnimateIconContext,
  type IconProps,
} from '@/components/animate-ui/icons/icon';

type ReceiptProps = IconProps<keyof typeof animations>;

const animations = {
  default: {
    paper: {
      initial: { y: 0 },
      animate: {
        y: [0, -2.5, 0.8, 0],
        transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
      },
    },
    symbol: {
      initial: { pathLength: 1, opacity: 1 },
      animate: {
        pathLength: [0, 1],
        opacity: [0, 1],
        transition: { duration: 0.32, delay: 0.1, ease: 'easeOut' },
      },
    },
    stem: {
      initial: { pathLength: 1, opacity: 1 },
      animate: {
        pathLength: [0, 1],
        opacity: [0, 1],
        transition: { duration: 0.24, delay: 0.22, ease: 'easeOut' },
      },
    },
  } satisfies Record<string, Variants>,
} as const;

function IconComponent({ size = 24, ...props }: ReceiptProps) {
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
      <motion.g variants={variants.paper} initial="initial" animate={controls}>
        <path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z" />
        <motion.path
          d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8"
          variants={variants.symbol}
          initial="initial"
          animate={controls}
        />
        <motion.path
          d="M12 17V7"
          variants={variants.stem}
          initial="initial"
          animate={controls}
        />
      </motion.g>
    </motion.svg>
  );
}

function Receipt(props: ReceiptProps) {
  return <IconWrapper icon={IconComponent} {...props} />;
}

export {
  animations,
  Receipt,
  Receipt as ReceiptIcon,
  type ReceiptProps,
  type ReceiptProps as ReceiptIconProps,
};
