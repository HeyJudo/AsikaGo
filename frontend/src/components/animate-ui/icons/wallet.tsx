'use client';

import { motion, type Variants } from 'motion/react';
import {
  getVariants,
  IconWrapper,
  useAnimateIconContext,
  type IconProps,
} from '@/components/animate-ui/icons/icon';

type WalletProps = IconProps<keyof typeof animations>;

const animations = {
  default: {
    group: {
      initial: { scale: 1 },
      animate: {
        scale: [1, 0.95, 1.03, 1],
        transition: { duration: 0.48, ease: 'easeInOut' },
      },
    },
    flap: {
      initial: { rotate: 0, y: 0, transformOrigin: '15% 30%' },
      animate: {
        rotate: [0, -8, 2, 0],
        y: [0, -1.2, 0],
        transformOrigin: '15% 30%',
        transition: { duration: 0.48, ease: [0.22, 1, 0.36, 1] },
      },
    },
  } satisfies Record<string, Variants>,
} as const;

function IconComponent({ size = 24, ...props }: WalletProps) {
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
        <motion.path
          d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"
          variants={variants.flap}
          initial="initial"
          animate={controls}
        />
        <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
      </motion.g>
    </motion.svg>
  );
}

function Wallet(props: WalletProps) {
  return <IconWrapper icon={IconComponent} {...props} />;
}

export {
  animations,
  Wallet,
  Wallet as WalletIcon,
  type WalletProps,
  type WalletProps as WalletIconProps,
};
