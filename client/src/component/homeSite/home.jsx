import './home.css';
import { Nav } from '../nav/nav';
import { Link } from 'react-router-dom';

export function Home() {
    const images = [
        "home/fantasia.jpg",
        "home/desert.jpg",
        "home/kasba.jpg",
        "home/riad.jpg",
        "home/fes.jpg",
        "home/hassan2.jpg",
        "home/marrakech1.jpg",
        "home/sahara.jpg"
    ];

    return (
        <div>
            <div
                className="Homecontainer"
                style={{
                    backgroundImage: `linear-gradient(rgba(7,11,17,0.72),rgba(7,11,17,0.82)), url(${images[Math.floor(Math.random() * images.length)]})`
                }}
            >
                <Nav />
                <div className="Homerow">
                    <div className="heroPanel">
                        <p className="heroEyebrow">Photo stories from Morocco</p>
                        <h1 className="MoroccoT">Morocco Travels</h1>
                        <p className="heroCopy">
                            Discover coastal light, desert color, medina texture, and city moments through a travel
                            gallery built for sharing beautiful places.
                        </p>
                        <div className="heroActions">
                            <Link to="/ExploreContry" className="Homebutton">Explore the gallery</Link>
                            <Link to="/create" className="ghostButton">Share a photo</Link>
                        </div>
                        <div className="heroHighlights">
                            <div className="highlightCard">
                                <span className="highlightNumber">3</span>
                                <span className="highlightLabel">Live city feeds</span>
                            </div>
                            <div className="highlightCard">
                                <span className="highlightNumber">100%</span>
                                <span className="highlightLabel">Visual-first layout</span>
                            </div>
                            <div className="highlightCard">
                                <span className="highlightNumber">1</span>
                                <span className="highlightLabel">Simple sharing space</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
