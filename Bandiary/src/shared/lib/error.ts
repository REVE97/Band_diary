/** Normalize thrown SDK errors without assuming every thrown value is an Error. */
export function errorDetails(value: unknown): { message: string; code: string; details: string; name: string; statusCode: string | number } {
  const record = value && typeof value === 'object' ? value : {}
  return {
    name: 'name' in record && typeof record.name === 'string' ? record.name : '',
    statusCode: 'statusCode' in record && (typeof record.statusCode === 'string' || typeof record.statusCode === 'number') ? record.statusCode : '',
    message: 'message' in record && typeof record.message === 'string' ? record.message : '',
    code: 'code' in record && typeof record.code === 'string' ? record.code : '',
    details: 'details' in record && typeof record.details === 'string' ? record.details : '',
  }
}
