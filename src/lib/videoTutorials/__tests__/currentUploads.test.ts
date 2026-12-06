/**
 * @jest-environment node
 */
import { getAll } from '@vercel/global-config';
import { currentUploads } from '../currentUploads';

jest.mock('@vercel/global-config', () => ({ getAll: jest.fn() }));
const mockGetAll = getAll as jest.Mock;

describe('currentUploads', () => {
  beforeEach(() => jest.clearAllMocks());

  it("uses the link store's current upload, which replaces a re-recorded video", async () => {
    mockGetAll.mockResolvedValue({ 'cancel-an-appointment': 'NewUpload01' });
    await expect(
      currentUploads({ 'cancel-an-appointment': 'OldUpload01' }),
    ).resolves.toEqual({
      'cancel-an-appointment': 'NewUpload01',
    });
    expect(mockGetAll).toHaveBeenCalledWith(['cancel-an-appointment']);
  });

  it('keeps the stored id when the store has none, or a value that is not a YouTube id', async () => {
    mockGetAll.mockResolvedValue({ a: 'https://evil.example/x' });
    await expect(
      currentUploads({ a: 'StoredId_0A', b: 'StoredId_0B' }),
    ).resolves.toEqual({
      a: 'StoredId_0A',
      b: 'StoredId_0B',
    });
  });

  it('keeps the stored ids when the store cannot be reached, so the page still renders', async () => {
    mockGetAll.mockRejectedValue(new Error('no connection string'));
    await expect(currentUploads({ a: 'StoredId_0A' })).resolves.toEqual({
      a: 'StoredId_0A',
    });
  });

  it('does not call the store when there is nothing to look up', async () => {
    await expect(currentUploads({})).resolves.toEqual({});
    expect(mockGetAll).not.toHaveBeenCalled();
  });
});
