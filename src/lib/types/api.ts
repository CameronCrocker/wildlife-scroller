export type ApiErrorCode = 'BAD_REQUEST' | 'UPSTREAM_TIMEOUT' | 'UPSTREAM_ERROR';

export interface ApiErrorResponse {
	error: {
		code: ApiErrorCode;
		message: string;
	};
}
