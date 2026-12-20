import { createElement, Fragment, FunctionComponent, ReactElement, ReactNode } from 'react';
import { type Mock, vi } from 'vitest';

type Props<T extends FunctionComponent<never>> = T extends FunctionComponent<infer P> ? P : never;
type MockedComponent<T extends FunctionComponent<never>> = Mock<(props: Props<T>) => ReactNode>;

function mockComponent<T extends FunctionComponent<never>>(
	element: ReactElement = createElement(Fragment),
): MockedComponent<T> {
	return vi.fn<(props: Props<T>) => ReactNode>(() => element);
}

export default mockComponent;
