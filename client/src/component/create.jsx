import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient, { getApiError, hasAuthToken } from '../api/client';
import { POST_CATEGORIES } from '../config/postCategories';
import './create.css'


function Create() {
const [title,setTitle]=useState("");
const [city,setCity]=useState("");
const [description,setDescription]=useState("");
const [category,setCategory]=useState("");
const [tags,setTags]=useState("");
const [isForSale, setIsForSale] = useState(false);
const [price, setPrice] = useState("");
const [currency, setCurrency] = useState("MAD");
const [licenseType, setLicenseType] = useState("personal");
const navigate = useNavigate()
const [errorMessage, setErrorMessage] = useState("");

const [fileName,setFileName]=useState("")
const onChangeFile = e =>{
  setFileName(e.target.files[0])
  setErrorMessage("")
}

const HundelSubmit  = async (e) =>{
  e.preventDefault();

  if (!hasAuthToken()) {
    setErrorMessage("Please login first");
    navigate("/Login");
    return;
  }

  if (!fileName) {
    setErrorMessage("Please select an image");
    return;
  }

  setErrorMessage("");

  const formData = new FormData();

  formData.append("description",description)  
  formData.append("articleImage",fileName)  
  formData.append("title",title)  
  formData.append("city",city)  
  formData.append("category",category)  
  formData.append("tags",tags)  
  formData.append("isForSale", isForSale)
  formData.append("price", price || "0")
  formData.append("currency", currency)
  formData.append("licenseType", licenseType)
  
  try {
    await apiClient.post(`/createPost`,formData);
    setTitle("");
    setCity("");
    setDescription("");
    setCategory("");
    setTags("");
    setFileName("");
    setIsForSale(false);
    setPrice("");
    setCurrency("MAD");
    setLicenseType("personal");
    navigate("/ExploreContry");
  } catch (error) {
    setErrorMessage(getApiError(error, "Post creation failed"));
  }

}
  return (
   <div className='body'>
    <main className="create-shell">
      <section className="card">
        <div className="card-image">
          <div className="card-heading">
            <span>Atlas Gallery</span>
            <h1>Create your post</h1>
          </div>
        </div>

        <form className="card-form" onSubmit={HundelSubmit} encType='multipart/form-data'>
          {errorMessage ? <p className="form-error">{errorMessage}</p> : null}

          <div className="form-grid">
            <label className="field">
              <span className="input-label">Title</span>
              <input
                className="input-field"
                value={title}
                onChange={e=>setTitle(e.target.value)}
                maxLength={120}
                placeholder="Blue hour over Hassan Tower"
                required
              />
            </label>

            <label className="field">
              <span className="input-label">City</span>
              <select className="input-field" value={city} onChange={e=>setCity(e.target.value)} required>
                <option value="">Select the city</option>
                <option value="Rabat">Rabat</option>
                <option value="Casa">Casa</option>
                <option value="Marakkech">Marakkech</option>
                <option value="Tanger">Tanger</option>
                <option value="Fes">Fes</option>
                <option value="Dakhla">Dakhla</option>
                <option value="Agadir">Agadir</option>
              </select>
            </label>

            <label className="field">
              <span className="input-label">Category</span>
              <select className="input-field" value={category} onChange={e=>setCategory(e.target.value)} required>
                <option value="">Select a category</option>
                {POST_CATEGORIES.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>

            <label className="field">
              <span className="input-label">Tags</span>
              <input
                className="input-field"
                value={tags}
                onChange={e=>setTags(e.target.value)}
                maxLength={180}
                placeholder="sunset, morocco, architecture"
              />
              <span className="field-note">Separate tags with commas. Leading # is okay.</span>
            </label>

            <label className="field field-full">
              <span className="input-label">Description</span>
              <textarea
                value={description}
                onChange={e=>setDescription(e.target.value)}
                className="input-field textarea-field"
                rows="4"
                required
              />
            </label>

            <div className="field field-full">
              <span className="input-label">Image</span>
              <label className="upload-box" htmlFor="articleImage">
                <input
                  id="articleImage"
                  type="file"
                  name="articleImage"
                  onChange={onChangeFile}
                  accept="image/*"
                  required
                />
                <span className="upload-title">{fileName ? fileName.name : "Choose an image"}</span>
                <span className="upload-note">JPG, PNG, or WEBP up to 5MB</span>
              </label>
            </div>
          </div>

          <div className="marketplace-panel">
            <label className="check-row">
              <input
                type="checkbox"
                checked={isForSale}
                onChange={e=>setIsForSale(e.target.checked)}
              />
              <span>
                <strong>Sell original file</strong>
                <small>Enable this to let buyers request the protected original download.</small>
              </span>
            </label>

            {isForSale ? (
              <div className="sale-grid">
                <label className="field">
                  <span className="input-label">Price</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={price}
                    onChange={e=>setPrice(e.target.value)}
                    className="input-field"
                    required
                  />
                </label>

                <label className="field">
                  <span className="input-label">Currency</span>
                  <select className="input-field" value={currency} onChange={e=>setCurrency(e.target.value)}>
                    <option value="MAD">MAD</option>
                  </select>
                </label>

                <label className="field">
                  <span className="input-label">License</span>
                  <select className="input-field" value={licenseType} onChange={e=>setLicenseType(e.target.value)}>
                    <option value="personal">Personal</option>
                    <option value="commercial">Commercial</option>
                  </select>
                </label>
              </div>
            ) : null}
          </div>

          <div className="action">
            <button type="submit" className="action-button">Publish post</button>
          </div>
        </form>
      </section>
    </main>
  </div>
  );
}
export default Create;
