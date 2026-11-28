import MediaLibrary from '@/components/admin/MediaLibrary';

export default function Media() {
  return (
    <>
      <h1>Media library</h1>
      <p className="lead">Photos, logos and films you have uploaded. You can also upload straight from any image field while editing a page.</p>
      <MediaLibrary />
    </>
  );
}
