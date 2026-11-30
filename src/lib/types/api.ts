export type ApiErrorCode =
	| 'BAD_REQUEST'
	| 'UPSTREAM_TIMEOUT'
	| 'UPSTREAM_RATE_LIMITED'
	| 'UPSTREAM_UNAVAILABLE'
	| 'UPSTREAM_INVALID_RESPONSE'
	| 'UPSTREAM_ERROR'
	| 'NETWORK_ERROR';

export interface ApiError {
	code: ApiErrorCode;
	message: string;
	retryable: boolean;
}

export interface ApiErrorResponse {
	error: ApiError;
}
